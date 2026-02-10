import { useEffect, useRef, useState } from "react";
import { useParams, useLocation } from "wouter";
import { Send, ArrowUp, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useConversation, useChatStream } from "@/hooks/use-chat";
import { ChatMessage } from "@/components/ChatMessage";
import { ScrollArea } from "@/components/ui/scroll-area";
import { motion, AnimatePresence } from "framer-motion";
import type { Message } from "@shared/models/chat";

export default function ChatPage() {
  const { id } = useParams<{ id: string }>();
  const conversationId = id ? parseInt(id) : null;
  const { data: conversation, isLoading: isFetching, error } = useConversation(conversationId);
  const { sendMessage, isLoading: isSending, streamingContent } = useChatStream();
  
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = textareaRef.current.scrollHeight + "px";
    }
  }, [input]);

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [conversation?.messages, streamingContent]);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || !conversationId || isSending) return;

    const content = input.trim();
    setInput("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";

    await sendMessage({ conversationId, content });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  if (!conversationId) return <EmptyState />;
  if (isFetching) return <LoadingState />;
  if (error || !conversation) return <ErrorState />;

  // Combine DB messages with streaming content for display
  const displayMessages = [...(conversation.messages || [])];
  if (isSending && streamingContent) {
    displayMessages.push({
      id: -1, // Temporary ID
      conversationId,
      role: "assistant",
      content: streamingContent,
      createdAt: new Date(),
    } as Message);
  }

  return (
    <div className="flex flex-col h-full bg-white relative">
      {/* Messages Area */}
      <div 
        ref={scrollRef} 
        className="flex-1 overflow-y-auto custom-scrollbar scroll-smooth"
      >
        <div className="max-w-3xl mx-auto w-full pb-32 pt-4">
          {displayMessages.length === 0 ? (
            <div className="h-[50vh] flex flex-col items-center justify-center text-center p-8 space-y-4 opacity-0 animate-in fade-in duration-500">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                <Send className="w-8 h-8 text-primary" />
              </div>
              <h2 className="text-2xl font-display font-bold text-foreground">
                How can I help you today?
              </h2>
              <p className="text-muted-foreground max-w-md">
                I can assist with medical information, symptom checking, and general healthcare queries.
              </p>
            </div>
          ) : (
            displayMessages.map((msg, idx) => (
              <ChatMessage 
                key={msg.id === -1 ? `stream-${idx}` : msg.id} 
                message={msg} 
                isStreaming={msg.id === -1 && isSending}
              />
            ))
          )}
          {isSending && !streamingContent && (
             <div className="px-4 md:px-8 py-4">
               <div className="flex items-center gap-2 text-muted-foreground text-sm animate-pulse">
                 <Loader2 className="w-4 h-4 animate-spin" />
                 Thinking...
               </div>
             </div>
          )}
        </div>
      </div>

      {/* Input Area - Fixed at bottom */}
      <div className="absolute bottom-0 left-0 right-0 bg-white/80 backdrop-blur-md border-t border-border/50 p-4 pb-6 z-10">
        <div className="max-w-3xl mx-auto relative">
          <form 
            onSubmit={handleSubmit}
            className="relative flex items-end gap-2 bg-slate-50 border border-input rounded-2xl shadow-sm focus-within:ring-2 focus-within:ring-primary/20 focus-within:border-primary transition-all p-2"
          >
            <Textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask a medical question..."
              className="min-h-[44px] max-h-[150px] w-full resize-none border-0 bg-transparent focus-visible:ring-0 px-3 py-2.5 text-base"
              rows={1}
            />
            <Button 
              type="submit" 
              disabled={!input.trim() || isSending}
              size="icon"
              className={cn(
                "h-10 w-10 shrink-0 rounded-xl transition-all duration-200",
                input.trim() ? "bg-primary text-primary-foreground shadow-md hover:shadow-lg" : "bg-muted text-muted-foreground"
              )}
            >
              {isSending ? <Loader2 className="w-5 h-5 animate-spin" /> : <ArrowUp className="w-5 h-5" />}
            </Button>
          </form>
          
          <div className="text-center mt-3">
            <p className="text-[10px] text-muted-foreground/60">
              Disclaimer: This AI assistant is for informational purposes only and does not provide professional medical advice. Always consult a doctor for serious concerns.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function EmptyState() {
  const [, setLocation] = useLocation();
  
  // Redirect logic or empty placeholder if visiting /chat without ID
  // For this app, let's just show a prompt to select a chat
  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-slate-50/50">
      <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mb-6 animate-in zoom-in duration-300">
        <Send className="w-10 h-10 text-primary" />
      </div>
      <h1 className="text-3xl font-display font-bold text-foreground mb-3">Welcome to MediBot</h1>
      <p className="text-muted-foreground max-w-md mb-8">
        Select a conversation from the sidebar or start a new consultation to begin receiving healthcare assistance.
      </p>
      <Button onClick={() => window.document.querySelector<HTMLButtonElement>('aside button')?.click()} size="lg" className="shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all">
        Start New Consultation
      </Button>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="flex-1 flex items-center justify-center">
      <Loader2 className="w-10 h-10 text-primary animate-spin" />
    </div>
  );
}

function ErrorState() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
      <h2 className="text-xl font-bold text-destructive mb-2">Failed to load chat</h2>
      <p className="text-muted-foreground">The conversation could not be found or there was an error.</p>
    </div>
  );
}
