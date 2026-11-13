import Link from "next/link";
import { MessageSquare, Megaphone, BookOpen, ArrowRight, Sparkles } from "lucide-react";

import { auth } from "@/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { listConversations } from "@/services/chat-service";
import { listPublishedAnnouncements } from "@/services/announcement-service";
import { listFaqCategories } from "@/services/faq-service";

export default async function StudentDashboardPage() {
  const session = await auth();
  const userId = session!.user.id;

  const [conversations, announcements, categories] = await Promise.all([
    listConversations(userId),
    listPublishedAnnouncements(),
    listFaqCategories(),
  ]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Welcome back, {session!.user.name?.split(" ")[0]}</h1>
        <p className="text-muted-foreground">Ask UniAssist anything, or browse what&apos;s new below.</p>
      </div>

      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="flex flex-col items-start justify-between gap-4 py-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <Sparkles className="size-5" />
            </span>
            <div>
              <p className="font-medium">Have a question?</p>
              <p className="text-sm text-muted-foreground">Ask about deadlines, fees, policies, and more.</p>
            </div>
          </div>
          <Button render={<Link href="/chat" />} nativeButton={false}>
            Start chatting <ArrowRight className="size-4" />
          </Button>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="flex items-center gap-2 text-base">
              <MessageSquare className="size-4" /> Recent conversations
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {conversations.length === 0 ? (
              <p className="text-sm text-muted-foreground">No conversations yet.</p>
            ) : (
              conversations.slice(0, 5).map((conversation) => (
                <Link
                  key={conversation.id}
                  href={`/chat/${conversation.id}`}
                  className="block truncate rounded-md px-2 py-1.5 text-sm hover:bg-accent"
                >
                  {conversation.title}
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="flex items-center gap-2 text-base">
              <Megaphone className="size-4" /> Announcements
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {announcements.length === 0 ? (
              <p className="text-sm text-muted-foreground">No announcements right now.</p>
            ) : (
              announcements.slice(0, 3).map((announcement) => (
                <div key={announcement.id} className="space-y-0.5">
                  <p className="text-sm font-medium">{announcement.title}</p>
                  <p className="line-clamp-2 text-xs text-muted-foreground">{announcement.body}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="flex items-center gap-2 text-base">
              <BookOpen className="size-4" /> Browse FAQs
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {categories.length === 0 ? (
              <p className="text-sm text-muted-foreground">No FAQ categories yet.</p>
            ) : (
              categories.map((category) => (
                <Link key={category.id} href={`/faqs?categoryId=${category.id}`}>
                  <Badge variant="secondary">{category.name}</Badge>
                </Link>
              ))
            )}
            <Link href="/faqs" className="mt-2 block text-sm font-medium text-primary">
              View all FAQs →
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
