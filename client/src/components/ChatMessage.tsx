import { cn } from "@/lib/utils";
import ReactMarkdown from "react-markdown";
import { Bot, User } from "lucide-react";
import { motion } from "framer-motion";
import type { Message } from "@shared/models/chat";

interface ChatMessageProps {
  message: Message;
  isStreaming?: boolean;
}

export function ChatMessage({ message, isStreaming }: ChatMessageProps) {
  const isAi = message.role === "assistant" || message.role === "model";
  
  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className={cn(
        "flex w-full gap-4 py-6 px-4 md:px-8",
        isAi ? "bg-muted/30" : "bg-transparent"
      )}
    >
      <div className={cn(
        "w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center shrink-0 shadow-sm border",
        isAi 
          ? "bg-white border-border text-primary" 
          : "bg-primary border-primary text-primary-foreground"
      )}>
        {isAi ? <Bot className="w-5 h-5 md:w-6 md:h-6" /> : <User className="w-5 h-5 md:w-6 md:h-6" />}
      </div>

      <div className="flex-1 min-w-0 space-y-1">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-sm font-semibold text-foreground">
            {isAi ? "Medical Assistant" : "You"}
          </span>
          <span className="text-xs text-muted-foreground">
            {new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
        
        <div className={cn(
          "prose prose-sm md:prose-base max-w-none break-words",
          isAi ? "prose-headings:text-primary" : "text-foreground/90"
        )}>
          <ReactMarkdown>{message.content}</ReactMarkdown>
          {isStreaming && (
            <span className="inline-block w-2 h-4 ml-1 align-middle bg-primary animate-pulse" />
          )}
        </div>
      </div>
    </motion.div>
  );
}
