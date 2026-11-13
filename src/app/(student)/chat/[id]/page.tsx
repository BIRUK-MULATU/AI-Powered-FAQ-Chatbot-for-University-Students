import { notFound } from "next/navigation";

import { auth } from "@/auth";
import { getConversation } from "@/services/chat-service";
import { ConversationSidebar } from "@/components/chatbot/conversation-sidebar";
import { ChatWindow } from "@/components/chatbot/chat-window";
import type { ChatMessage } from "@/types/chat";

export default async function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth();
  const conversation = await getConversation(session!.user.id, id);

  if (!conversation) notFound();

  const messages: ChatMessage[] = conversation.messages.map((m) => ({
    id: m.id,
    role: m.role === "USER" ? "USER" : "ASSISTANT",
    content: m.content,
    citations: m.citations as ChatMessage["citations"],
  }));

  return (
    <div className="-mx-4 -my-8 flex sm:-mx-6">
      <ConversationSidebar />
      <div className="flex-1">
        <ChatWindow conversationId={conversation.id} initialMessages={messages} />
      </div>
    </div>
  );
}
