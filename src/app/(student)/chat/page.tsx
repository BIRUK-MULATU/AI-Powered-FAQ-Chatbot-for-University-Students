import { ConversationSidebar } from "@/components/chatbot/conversation-sidebar";
import { ChatWindow } from "@/components/chatbot/chat-window";

export default function NewChatPage() {
  return (
    <div className="-mx-4 -my-8 flex sm:-mx-6">
      <ConversationSidebar />
      <div className="flex-1">
        <ChatWindow conversationId={null} initialMessages={[]} />
      </div>
    </div>
  );
}
