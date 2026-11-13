"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

type Category = { id: string; name: string };
type Faq = {
  id: string;
  question: string;
  answer: string;
  categoryId: string;
  category: { name: string };
  keywords: string[];
  language: "EN" | "AM";
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
};

const STATUS_VARIANT = { PUBLISHED: "default", DRAFT: "secondary", ARCHIVED: "secondary" } as const;

export function FaqManager({ initialFaqs, categories }: { initialFaqs: Faq[]; categories: Category[] }) {
  const router = useRouter();
  const [faqs, setFaqs] = useState(initialFaqs);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Faq | null>(null);
  const [saving, setSaving] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [localCategories, setLocalCategories] = useState(categories);

  function openCreate() {
    setEditing(null);
    setOpen(true);
  }

  function openEdit(faq: Faq) {
    setEditing(faq);
    setOpen(true);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    const formData = new FormData(event.currentTarget);
    const payload = {
      question: formData.get("question"),
      answer: formData.get("answer"),
      categoryId: formData.get("categoryId"),
      keywords: String(formData.get("keywords") ?? "")
        .split(",")
        .map((k) => k.trim())
        .filter(Boolean),
      language: formData.get("language"),
      status: formData.get("status"),
    };

    const response = editing
      ? await fetch(`/api/faqs/${editing.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        })
      : await fetch("/api/faqs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

    setSaving(false);

    if (!response.ok) {
      toast.error("Could not save FAQ");
      return;
    }

    toast.success(editing ? "FAQ updated" : "FAQ created");
    setOpen(false);
    router.refresh();
    const { faq } = await response.json();
    setFaqs((prev) => (editing ? prev.map((f) => (f.id === faq.id ? faq : f)) : [faq, ...prev]));
  }

  async function handleDelete(id: string) {
    const response = await fetch(`/api/faqs/${id}`, { method: "DELETE" });
    if (!response.ok) {
      toast.error("Could not delete FAQ");
      return;
    }
    setFaqs((prev) => prev.filter((f) => f.id !== id));
  }

  async function handleAddCategory() {
    if (!newCategoryName.trim()) return;
    const slug = newCategoryName.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const response = await fetch("/api/faq-categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newCategoryName.trim(), slug, order: localCategories.length }),
    });
    if (!response.ok) {
      toast.error("Could not add category");
      return;
    }
    const { category } = await response.json();
    setLocalCategories((prev) => [...prev, category]);
    setNewCategoryName("");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        {localCategories.map((category) => (
          <Badge key={category.id} variant="secondary">
            {category.name}
          </Badge>
        ))}
        <div className="flex items-center gap-1">
          <Input
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            placeholder="New category"
            className="h-8 w-40"
          />
          <Button size="sm" variant="outline" onClick={handleAddCategory}>
            Add
          </Button>
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger render={<Button onClick={openCreate} className="gap-2" />}>
          <Plus className="size-4" /> New FAQ
        </DialogTrigger>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit FAQ" : "New FAQ"}</DialogTitle>
            <DialogDescription>Published FAQs are visible to students immediately.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="question">Question</Label>
              <Input id="question" name="question" defaultValue={editing?.question} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="answer">Answer</Label>
              <Textarea id="answer" name="answer" rows={4} defaultValue={editing?.answer} required />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="categoryId">Category</Label>
                <Select name="categoryId" defaultValue={editing?.categoryId}>
                  <SelectTrigger id="categoryId">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {localCategories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="language">Language</Label>
                <Select name="language" defaultValue={editing?.language ?? "EN"}>
                  <SelectTrigger id="language">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="EN">English</SelectItem>
                    <SelectItem value="AM">Amharic</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="keywords">Keywords (comma separated)</Label>
                <Input id="keywords" name="keywords" defaultValue={editing?.keywords.join(", ")} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select name="status" defaultValue={editing?.status ?? "DRAFT"}>
                  <SelectTrigger id="status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="DRAFT">Draft</SelectItem>
                    <SelectItem value="PUBLISHED">Published</SelectItem>
                    <SelectItem value="ARCHIVED">Archived</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Question</TableHead>
            <TableHead>Category</TableHead>
            <TableHead>Language</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {faqs.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5} className="text-center text-muted-foreground">
                No FAQs yet.
              </TableCell>
            </TableRow>
          ) : (
            faqs.map((faq) => (
              <TableRow key={faq.id}>
                <TableCell className="max-w-xs truncate font-medium">{faq.question}</TableCell>
                <TableCell className="text-muted-foreground">{faq.category.name}</TableCell>
                <TableCell className="text-muted-foreground">{faq.language}</TableCell>
                <TableCell>
                  <Badge variant={STATUS_VARIANT[faq.status]}>{faq.status}</Badge>
                </TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="icon" onClick={() => openEdit(faq)} aria-label="Edit">
                    <Pencil className="size-4" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => void handleDelete(faq.id)} aria-label="Delete">
                    <Trash2 className="size-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
