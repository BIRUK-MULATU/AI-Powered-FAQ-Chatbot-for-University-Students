"use client";

import { useState } from "react";
import { Bot, User, Copy, Check, RotateCcw, ThumbsUp, ThumbsDown } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { SourceCitations } from "@/components/chatbot/source-citation";
import type { ChatMessage } from "@/types/chat";
import { cn } from "@/lib/utils";

export function MessageBubble({
  message,
  onRegenerate,
  isLast,
}: {
  message: ChatMessage;
  onRegenerate?: () => void;
  isLast?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const [rated, setRated] = useState<"UP" | "DOWN" | null>(null);
  const isUser = message.role === "USER";

  async function copyText() {
    await navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  async function sendFeedback(rating: "UP" | "DOWN") {
    setRated(rating);
    const response = await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messageId: message.id, rating }),
    });
    if (!response.ok) toast.error("Could not save feedback");
  }

  return (
    <div className={cn("flex gap-3", isUser ? "justify-end" : "justify-start")}>
      {!isUser && (
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Bot className="size-4" />
        </span>
      )}
      <div className={cn("max-w-[75%] space-y-1", isUser && "flex flex-col items-end")}>
        <div
          className={cn(
            "rounded-2xl px-4 py-2.5 text-sm whitespace-pre-wrap",
            isUser ? "bg-primary text-primary-foreground" : "bg-muted",
          )}
        >
          {message.content || (message.pending ? "..." : "")}
          {!isUser && message.citations && <SourceCitations citations={message.citations} />}
        </div>
        {!isUser && !message.pending && message.content && (
          <div className="flex items-center gap-1 px-1 text-muted-foreground">
            <Button variant="ghost" size="icon" className="size-7" onClick={copyText} aria-label="Copy">
              {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
            </Button>
            {isLast && onRegenerate && (
              <Button variant="ghost" size="icon" className="size-7" onClick={onRegenerate} aria-label="Regenerate">
                <RotateCcw className="size-3.5" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              className={cn("size-7", rated === "UP" && "text-primary")}
              onClick={() => sendFeedback("UP")}
              aria-label="Good response"
            >
              <ThumbsUp className="size-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className={cn("size-7", rated === "DOWN" && "text-destructive")}
              onClick={() => sendFeedback("DOWN")}
              aria-label="Bad response"
            >
              <ThumbsDown className="size-3.5" />
            </Button>
          </div>
        )}
      </div>
      {isUser && (
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted">
          <User className="size-4" />
        </span>
      )}
    </div>
  );
}
