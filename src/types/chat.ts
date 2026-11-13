export type Citation = {
  documentId: string;
  documentTitle: string;
  pageNumber: number | null;
  sectionTitle: string | null;
  excerpt: string;
  score: number;
};

export type ChatMessage = {
  id: string;
  role: "USER" | "ASSISTANT";
  content: string;
  citations?: Citation[] | null;
  pending?: boolean;
};
