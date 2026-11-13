"use client";

import { useEffect, useState } from "react";
import { Bot, User, FileText } from "lucide-react";

const SCRIPT = [
  { role: "user" as const, text: "When is the deadline to apply for a tuition fee waiver?" },
  {
    role: "assistant" as const,
    text: "Tuition fee waiver applications for this semester are due by the 15th of the month, according to the Financial Aid Policy.",
    source: "AAU Financial Aid Policy 2026.pdf · page 3",
  },
  { role: "user" as const, text: "Can I apply if I'm on probation?" },
  {
    role: "assistant" as const,
    text: "I couldn't find verified information on fee waivers for students on academic probation. Please contact the Financial Aid Office directly to confirm.",
    source: undefined,
  },
];

export function ChatbotDemo() {
  const [visibleCount, setVisibleCount] = useState(1);

  useEffect(() => {
    const atEnd = visibleCount >= SCRIPT.length;
    const timeout = setTimeout(
      () => setVisibleCount((n) => (atEnd ? 1 : n + 1)),
      atEnd ? 2000 : 800,
    );
    return () => clearTimeout(timeout);
  }, [visibleCount]);

  return (
    <div className="w-full max-w-md rounded-2xl border bg-card shadow-xl">
      <div className="flex items-center gap-2 border-b px-4 py-3">
        <span className="flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <Bot className="size-4" />
        </span>
        <div>
          <p className="text-sm font-medium">UniAssist</p>
          <p className="text-xs text-muted-foreground">Online · answers grounded in your documents</p>
        </div>
      </div>
      <div className="flex flex-col gap-4 p-4 min-h-[280px]">
        {SCRIPT.slice(0, visibleCount).map((item, i) => (
          <div
            key={i}
            className={`flex gap-2 ${item.role === "user" ? "justify-end" : "justify-start"} animate-in fade-in slide-in-from-bottom-2`}
          >
            {item.role === "assistant" && (
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Bot className="size-3.5" />
              </span>
            )}
            <div
              className={`max-w-[85%] rounded-xl px-3 py-2 text-sm ${
                item.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted"
              }`}
            >
              {item.text}
              {"source" in item && item.source && (
                <div className="mt-2 flex items-center gap-1 rounded-md bg-background/60 px-2 py-1 text-[11px] text-muted-foreground">
                  <FileText className="size-3" /> {item.source}
                </div>
              )}
            </div>
            {item.role === "user" && (
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted">
                <User className="size-3.5" />
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
