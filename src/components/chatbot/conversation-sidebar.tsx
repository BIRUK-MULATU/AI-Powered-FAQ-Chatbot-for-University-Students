"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Plus, Trash2, MessageSquare } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Conversation = { id: string; title: string };

export function ConversationSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [conversations, setConversations] = useState<Conversation[] | null>(null);

  useEffect(() => {
    fetch("/api/conversations")
      .then((res) => res.json())
      .then((data) => setConversations(data.conversations ?? []))
      .catch(() => setConversations([]));
  }, [pathname]);

  async function handleDelete(id: string) {
    const response = await fetch(`/api/conversations/${id}`, { method: "DELETE" });
    if (!response.ok) {
      toast.error("Could not delete conversation");
      return;
    }
    setConversations((prev) => prev?.filter((c) => c.id !== id) ?? null);
    if (pathname === `/chat/${id}`) router.push("/chat");
  }

  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r md:flex">
      <div className="p-3">
        <Button render={<Link href="/chat" />} nativeButton={false} variant="outline" className="w-full justify-start gap-2">
          <Plus className="size-4" /> New conversation
        </Button>
      </div>
      <div className="flex-1 space-y-1 overflow-y-auto px-2">
        {conversations === null ? (
          <p className="px-2 text-sm text-muted-foreground">Loading…</p>
        ) : conversations.length === 0 ? (
          <p className="px-2 text-sm text-muted-foreground">No conversations yet.</p>
        ) : (
          conversations.map((conversation) => {
            const active = pathname === `/chat/${conversation.id}`;
            return (
              <div
                key={conversation.id}
                className={cn(
                  "group flex items-center gap-1 rounded-md px-2 py-1.5",
                  active ? "bg-accent" : "hover:bg-accent/60",
                )}
              >
                <Link
                  href={`/chat/${conversation.id}`}
                  className="flex min-w-0 flex-1 items-center gap-2 text-sm"
                >
                  <MessageSquare className="size-3.5 shrink-0 text-muted-foreground" />
                  <span className="truncate">{conversation.title}</span>
                </Link>
                <button
                  onClick={() => void handleDelete(conversation.id)}
                  className="shrink-0 text-muted-foreground opacity-0 hover:text-destructive group-hover:opacity-100"
                  aria-label="Delete conversation"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
