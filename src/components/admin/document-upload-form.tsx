"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { UploadCloud } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function DocumentUploadForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [uploading, setUploading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setUploading(true);

    const formData = new FormData(event.currentTarget);
    const response = await fetch("/api/documents", { method: "POST", body: formData });

    setUploading(false);

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      toast.error(data.error ?? "Upload failed");
      return;
    }

    toast.success("Document uploaded and processed");
    formRef.current?.reset();
    router.refresh();
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <div className="flex-1 space-y-2">
        <Label htmlFor="title">Title</Label>
        <Input id="title" name="title" placeholder="e.g. Academic Regulations 2026" />
      </div>
      <div className="flex-1 space-y-2">
        <Label htmlFor="file">File (PDF, DOCX, TXT)</Label>
        <Input id="file" name="file" type="file" accept=".pdf,.docx,.txt" required />
      </div>
      <Button type="submit" disabled={uploading} className="gap-2">
        <UploadCloud className="size-4" /> {uploading ? "Uploading..." : "Upload"}
      </Button>
    </form>
  );
}
