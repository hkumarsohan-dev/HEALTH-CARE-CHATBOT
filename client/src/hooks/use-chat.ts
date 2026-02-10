import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";
import { useState, useRef } from "react";
import type { Message } from "@shared/models/chat";

// ============================================
// Types
// ============================================

// Manually defining types based on schema inference to ensure frontend stability
export interface Conversation {
  id: number;
  title: string;
  createdAt: string;
}

export interface ConversationDetail extends Conversation {
  messages: Message[];
}

export interface SendMessageParams {
  conversationId: number;
  content: string;
}

// ============================================
// Hooks
// ============================================

export function useConversations() {
  return useQuery({
    queryKey: [api.conversations.list.path],
    queryFn: async () => {
      const res = await fetch(api.conversations.list.path);
      if (!res.ok) throw new Error("Failed to fetch conversations");
      return api.conversations.list.responses[200].parse(await res.json());
    },
  });
}

export function useConversation(id: number | null) {
  return useQuery({
    queryKey: [api.conversations.get.path, id],
    enabled: !!id,
    queryFn: async () => {
      if (!id) throw new Error("ID required");
      const url = buildUrl(api.conversations.get.path, { id });
      const res = await fetch(url);
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch conversation");
      return api.conversations.get.responses[200].parse(await res.json());
    },
  });
}

export function useCreateConversation() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (title?: string) => {
      const res = await fetch(api.conversations.create.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title }),
      });
      if (!res.ok) throw new Error("Failed to create conversation");
      return api.conversations.create.responses[201].parse(await res.json());
    },
    onSuccess: (newConv) => {
      queryClient.invalidateQueries({ queryKey: [api.conversations.list.path] });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to create new chat.",
      });
    },
  });
}

export function useDeleteConversation() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.conversations.delete.path, { id });
      const res = await fetch(url, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete conversation");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.conversations.list.path] });
      toast({
        title: "Deleted",
        description: "Conversation deleted successfully.",
      });
    },
  });
}

// ============================================
// Streaming Chat Hook
// ============================================

export function useChatStream() {
  const queryClient = useQueryClient();
  const [isLoading, setIsLoading] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const abortControllerRef = useRef<AbortController | null>(null);
  const { toast } = useToast();

  const sendMessage = async ({ conversationId, content }: SendMessageParams) => {
    setIsLoading(true);
    setStreamingContent(""); // Reset stream buffer
    
    // Create new abort controller
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    try {
      // 1. Optimistically add user message to cache
      const userMsg: Message = {
        id: Date.now(), // Temp ID
        conversationId,
        role: "user",
        content,
        createdAt: new Date(),
      };

      queryClient.setQueryData(
        [api.conversations.get.path, conversationId],
        (old: ConversationDetail | undefined) => {
          if (!old) return old;
          return { ...old, messages: [...old.messages, userMsg] };
        }
      );

      // 2. Start streaming request
      const url = buildUrl(api.conversations.sendMessage.path, { id: conversationId });
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) throw new Error("Failed to send message");
      if (!response.body) throw new Error("No response body");

      // 3. Process Stream
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let fullAiResponse = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        buffer += chunk;
        
        const lines = buffer.split('\n');
        buffer = lines.pop() || ""; // Keep incomplete line in buffer

        for (const line of lines) {
          if (line.trim().startsWith('data: ')) {
            const jsonStr = line.trim().slice(6);
            if (!jsonStr) continue;
            
            try {
              const data = JSON.parse(jsonStr);
              if (data.content) {
                fullAiResponse += data.content;
                setStreamingContent(prev => prev + data.content);
              }
              if (data.error) {
                throw new Error(data.error);
              }
            } catch (e) {
              console.error("Error parsing SSE data", e);
            }
          }
        }
      }

      // 4. Request finished - invalidate to get final DB state (clean IDs, etc)
      queryClient.invalidateQueries({ 
        queryKey: [api.conversations.get.path, conversationId] 
      });

    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      
      console.error("Streaming error:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to send message. Please try again.",
      });
      // Rollback optimistic update on error would be ideal here
      queryClient.invalidateQueries({ 
        queryKey: [api.conversations.get.path, conversationId] 
      });
    } finally {
      setIsLoading(false);
      setStreamingContent("");
      abortControllerRef.current = null;
    }
  };

  const abort = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setIsLoading(false);
    }
  };

  return {
    sendMessage,
    isLoading,
    streamingContent,
    abort
  };
}
