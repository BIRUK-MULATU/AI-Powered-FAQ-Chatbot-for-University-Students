import { FileText } from "lucide-react";

import type { Citation } from "@/types/chat";

export function SourceCitations({ citations }: { citations: Citation[] }) {
  if (citations.length === 0) return null;

  return (
    <div className="mt-3 space-y-2 border-t pt-3">
      <p className="text-xs font-medium text-muted-foreground">Sources</p>
      {citations.map((citation, index) => (
        <div key={`${citation.documentId}-${index}`} className="rounded-md bg-background/60 p-2 text-xs">
          <div className="flex items-center gap-1.5 font-medium">
            <FileText className="size-3.5 shrink-0" />
            <span className="truncate">{citation.documentTitle}</span>
            {citation.pageNumber && <span className="text-muted-foreground">· p.{citation.pageNumber}</span>}
          </div>
          <p className="mt-1 line-clamp-2 text-muted-foreground">{citation.excerpt}</p>
        </div>
      ))}
    </div>
  );
}
