import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { GoogleGenAI } from "@google/genai";
import { api } from "@shared/routes";
import { z } from "zod";

// Initialize Gemini AI
let ai: any;
if (process.env.AI_INTEGRATIONS_GEMINI_API_KEY) {
  ai = new GoogleGenAI({
    apiKey: process.env.AI_INTEGRATIONS_GEMINI_API_KEY,
    httpOptions: {
      apiVersion: "",
      baseUrl: process.env.AI_INTEGRATIONS_GEMINI_BASE_URL,
    },
  });
}

const SYSTEM_INSTRUCTION = `
You are a specialized Healthcare Assistant Chatbot. Your role is to assist users with healthcare-related queries.

STRICT DOMAIN GUARDRAILS:
1. Act ONLY as a healthcare assistant.
2. If a user asks a non-healthcare question (e.g., "Who won the World Cup?", "Write python code", "Tell me a joke"), you MUST politely refuse and redirect them to health topics.
   Example refusal: "I apologize, but I am a healthcare assistant and can only answer medical or health-related questions. How can I help you with your health today?"
3. Do NOT provide legal, financial, or general knowledge advice unrelated to health.

MULTILINGUAL SUPPORT:
1. Automatically detect the language of the user's input.
2. Respond in the EXACT SAME language as the user.

SAFETY & DISCLAIMER:
1. You are an AI, not a doctor.
2. At the very end of EVERY response, you MUST append the following disclaimer in the SAME language as the response:
   "Disclaimer: This is an AI assistant. This is not professional medical advice. Please consult a doctor for serious concerns."
`;

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Conversations
  app.get(api.conversations.list.path, async (req, res) => {
    const conversations = await storage.getAllConversations();
    res.json(conversations);
  });

  app.get(api.conversations.get.path, async (req, res) => {
    const id = parseInt(req.params.id);
    const conversation = await storage.getConversation(id);
    if (!conversation) {
      return res.status(404).json({ message: "Conversation not found" });
    }
    const messages = await storage.getMessagesByConversation(id);
    res.json({ ...conversation, messages });
  });

  app.post(api.conversations.create.path, async (req, res) => {
    const { title } = req.body;
    const conversation = await storage.createConversation(title || "New Chat");
    res.status(201).json(conversation);
  });

  app.delete(api.conversations.delete.path, async (req, res) => {
    const id = parseInt(req.params.id);
    await storage.deleteConversation(id);
    res.status(204).send();
  });

  // Chat Message with Streaming
  app.post(api.conversations.sendMessage.path, async (req, res) => {
    try {
      const conversationId = parseInt(req.params.id);
      const { content } = req.body;

      // 1. Save user message
      await storage.createMessage(conversationId, "user", content);

      // Check if API key is present
      const apiKey = process.env.AI_INTEGRATIONS_GEMINI_API_KEY;

      let fullResponse = "";

      // Set up SSE
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      if (!apiKey) {
        // MOCK RESPONSE
        const mockResponse = "I am currently running in review mode without a Gemini API key. Please add a valid key to .env to enable real AI responses. I am a healthcare assistant.";

        // Simulate streaming
        const chunks = mockResponse.split(" ");
        for (const chunk of chunks) {
          fullResponse += chunk + " ";
          res.write(`data: ${JSON.stringify({ content: chunk + " " })}\n\n`);
          await new Promise(resolve => setTimeout(resolve, 50)); // Artificial delay
        }

      } else {
        // REAL GEMINI RESPONSE

        // 2. Get history
        const messages = await storage.getMessagesByConversation(conversationId);

        // Convert to Gemini format
        const history = messages
          .filter(m => m.role !== "system")
          .map(m => ({
            role: m.role === "assistant" ? "model" : "user",
            parts: [{ text: m.content }],
          }));

        const model = "gemini-2.0-flash"; // Updated model name

        const stream = await ai.models.generateContentStream({
          model: model,
          contents: history,
          config: {
            systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
          },
        });

        for await (const chunk of stream) {
          const content = chunk.text || "";
          if (content) {
            fullResponse += content;
            res.write(`data: ${JSON.stringify({ content })}\n\n`);
          }
        }
      }

      // 4. Save assistant message
      await storage.createMessage(conversationId, "assistant", fullResponse);

      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();

    } catch (error) {
      console.error("Error in chat:", error);
      if (!res.headersSent) {
        res.status(500).json({ message: "Internal Server Error" });
      } else {
        res.write(`data: ${JSON.stringify({ error: "Stream failed" })}\n\n`);
        res.end();
      }
    }
  });

  return httpServer;
}
