"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Send } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { MessageBubble } from "@/components/chatbot/message-bubble";
import { SuggestedQuestions } from "@/components/chatbot/suggested-questions";
import type { ChatMessage, Citation } from "@/types/chat";

function base64ToUtf8(base64: string) {
  const binary = atob(base64);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

type ConversationResponse = {
  conversation: {
    id: string;
    messages: { id: string; role: "USER" | "ASSISTANT"; content: string; citations: Citation[] | null }[];
  };
};

export function ChatWindow({
  conversationId: initialConversationId,
  initialMessages,
}: {
  conversationId: string | null;
  initialMessages: ChatMessage[];
}) {
  const router = useRouter();
  const [conversationId, setConversationId] = useState(initialConversationId);
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [, startTransition] = useTransition();
  const lastUserMessage = useRef<string | null>(null);

  async function sendMessage(text: string) {
    if (!text.trim() || isStreaming) return;
    lastUserMessage.current = text;
    setInput("");
    setIsStreaming(true);

    const userMessage: ChatMessage = { id: `local-${Date.now()}`, role: "USER", content: text };
    const assistantMessage: ChatMessage = { id: `local-${Date.now() + 1}`, role: "ASSISTANT", content: "", pending: true };
    setMessages((prev) => [...prev, userMessage, assistantMessage]);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId: conversationId ?? undefined, message: text }),
      });

      if (!response.ok || !response.body) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error ?? "Something went wrong");
      }

      const newConversationId = response.headers.get("x-uniassist-conversation-id");
      const citationsHeader = response.headers.get("x-uniassist-citations");
      const citations: Citation[] = citationsHeader ? JSON.parse(base64ToUtf8(citationsHeader)) : [];

      if (newConversationId && newConversationId !== conversationId) {
        setConversationId(newConversationId);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullText = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        fullText += decoder.decode(value, { stream: true });
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantMessage.id ? { ...m, content: fullText, pending: true } : m)),
        );
      }

      setMessages((prev) =>
        prev.map((m) => (m.id === assistantMessage.id ? { ...m, content: fullText, citations, pending: false } : m)),
      );

      // Refetch to pick up authoritative DB ids (needed for feedback) and
      // keep the sidebar/conversation list in sync.
      const idToFetch = newConversationId ?? conversationId;
      if (idToFetch) {
        const confirmRes = await fetch(`/api/conversations/${idToFetch}`);
        if (confirmRes.ok) {
          const data: ConversationResponse = await confirmRes.json();
          setMessages(
            data.conversation.messages.map((m) => ({
              id: m.id,
              role: m.role,
              content: m.content,
              citations: m.citations,
            })),
          );
        }
        if (!initialConversationId) {
          startTransition(() => router.replace(`/chat/${idToFetch}`));
        }
        router.refresh();
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not send message");
      setMessages((prev) => prev.filter((m) => m.id !== userMessage.id && m.id !== assistantMessage.id));
    } finally {
      setIsStreaming(false);
    }
  }

  function regenerate() {
    if (!lastUserMessage.current) return;
    setMessages((prev) => prev.slice(0, -1));
    void sendMessage(lastUserMessage.current);
  }

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col">
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {messages.length === 0 ? (
          <SuggestedQuestions onPick={(q) => void sendMessage(q)} />
        ) : (
          messages.map((message, index) => (
            <MessageBubble
              key={message.id}
              message={message}
              isLast={index === messages.length - 1}
              onRegenerate={regenerate}
            />
          ))
        )}
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          void sendMessage(input);
        }}
        className="flex items-end gap-2 border-t p-4"
      >
        <Textarea
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              void sendMessage(input);
            }
          }}
          placeholder="Ask about deadlines, fees, policies..."
          className="min-h-11 flex-1 resize-none"
          disabled={isStreaming}
        />
        <Button type="submit" size="icon" disabled={isStreaming || !input.trim()} aria-label="Send">
          <Send className="size-4" />
        </Button>
      </form>
    </div>
  );
}
