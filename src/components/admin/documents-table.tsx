"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

type DocumentRow = {
  id: string;
  title: string;
  fileType: string;
  status: string;
  fileSize: number;
  createdAt: Date | string;
  uploadedBy: { name: string };
};

const STATUS_VARIANT: Record<string, "default" | "secondary" | "destructive"> = {
  INDEXED: "default",
  PROCESSING: "secondary",
  UPLOADED: "secondary",
  FAILED: "destructive",
  ARCHIVED: "secondary",
};

export function DocumentsTable({ documents }: { documents: DocumentRow[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);

  async function reprocess(id: string) {
    setBusyId(id);
    const response = await fetch(`/api/documents/${id}/reprocess`, { method: "POST" });
    setBusyId(null);
    if (!response.ok) {
      toast.error("Reprocessing failed");
      return;
    }
    toast.success("Document reprocessed");
    router.refresh();
  }

  async function remove(id: string) {
    setBusyId(id);
    const response = await fetch(`/api/documents/${id}`, { method: "DELETE" });
    setBusyId(null);
    if (!response.ok) {
      toast.error("Could not delete document");
      return;
    }
    toast.success("Document deleted");
    router.refresh();
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Title</TableHead>
          <TableHead>Type</TableHead>
          <TableHead>Size</TableHead>
          <TableHead>Uploaded by</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {documents.length === 0 ? (
          <TableRow>
            <TableCell colSpan={6} className="text-center text-muted-foreground">
              No documents uploaded yet.
            </TableCell>
          </TableRow>
        ) : (
          documents.map((doc) => (
            <TableRow key={doc.id}>
              <TableCell className="font-medium">{doc.title}</TableCell>
              <TableCell className="text-muted-foreground">{doc.fileType}</TableCell>
              <TableCell className="text-muted-foreground">{(doc.fileSize / 1024).toFixed(0)} KB</TableCell>
              <TableCell className="text-muted-foreground">{doc.uploadedBy.name}</TableCell>
              <TableCell>
                <Badge variant={STATUS_VARIANT[doc.status] ?? "secondary"}>{doc.status}</Badge>
              </TableCell>
              <TableCell className="text-right">
                <Button
                  variant="ghost"
                  size="icon"
                  disabled={busyId === doc.id}
                  onClick={() => void reprocess(doc.id)}
                  aria-label="Reprocess"
                >
                  <RefreshCw className="size-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  disabled={busyId === doc.id}
                  onClick={() => void remove(doc.id)}
                  aria-label="Delete"
                >
                  <Trash2 className="size-4" />
                </Button>
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}
