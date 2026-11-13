import { Bot } from "lucide-react";

const SUGGESTIONS = [
  "What documents do I need for registration?",
  "When is the tuition payment deadline?",
  "How do I request an official transcript?",
  "What's the policy on academic probation?",
];

export function SuggestedQuestions({ onPick }: { onPick: (question: string) => void }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-6 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
        <Bot className="size-6" />
      </span>
      <div>
        <p className="text-lg font-medium">Ask UniAssist anything</p>
        <p className="text-sm text-muted-foreground">Try one of these, or type your own question below.</p>
      </div>
      <div className="grid w-full max-w-lg gap-2 sm:grid-cols-2">
        {SUGGESTIONS.map((question) => (
          <button
            key={question}
            onClick={() => onPick(question)}
            className="rounded-lg border p-3 text-left text-sm hover:bg-accent"
          >
            {question}
          </button>
        ))}
      </div>
    </div>
  );
}
