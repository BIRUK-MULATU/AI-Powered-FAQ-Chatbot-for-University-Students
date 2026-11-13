"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type Config = {
  welcomeMessage: string;
  supportedLanguages: ("EN" | "AM")[];
  aiUsageLimitPerDay: number;
  retrievalTopK: number;
  retrievalMinScore: number;
  modelName: string;
  contactEmail: string | null;
};

export function SettingsForm({ initial }: { initial: Config }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    const formData = new FormData(event.currentTarget);

    const payload = {
      welcomeMessage: formData.get("welcomeMessage"),
      supportedLanguages: formData.getAll("supportedLanguages"),
      aiUsageLimitPerDay: Number(formData.get("aiUsageLimitPerDay")),
      retrievalTopK: Number(formData.get("retrievalTopK")),
      retrievalMinScore: Number(formData.get("retrievalMinScore")),
      modelName: formData.get("modelName"),
      contactEmail: formData.get("contactEmail") || null,
    };

    const response = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    setSaving(false);
    if (!response.ok) {
      toast.error("Could not save settings");
      return;
    }
    toast.success("Settings saved");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-xl space-y-4">
      <div className="space-y-2">
        <Label htmlFor="welcomeMessage">Chatbot welcome message</Label>
        <Textarea id="welcomeMessage" name="welcomeMessage" defaultValue={initial.welcomeMessage} rows={2} />
      </div>

      <div className="space-y-2">
        <Label>Supported languages</Label>
        <div className="flex gap-4 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              name="supportedLanguages"
              value="EN"
              defaultChecked={initial.supportedLanguages.includes("EN")}
            />
            English
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              name="supportedLanguages"
              value="AM"
              defaultChecked={initial.supportedLanguages.includes("AM")}
            />
            Amharic
          </label>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="aiUsageLimitPerDay">Daily AI usage limit (per student)</Label>
          <Input id="aiUsageLimitPerDay" name="aiUsageLimitPerDay" type="number" min={1} defaultValue={initial.aiUsageLimitPerDay} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="modelName">Model</Label>
          <Input id="modelName" name="modelName" defaultValue={initial.modelName} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="retrievalTopK">Retrieval top-K</Label>
          <Input id="retrievalTopK" name="retrievalTopK" type="number" min={1} max={20} defaultValue={initial.retrievalTopK} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="retrievalMinScore">Retrieval min. similarity (0-1)</Label>
          <Input
            id="retrievalMinScore"
            name="retrievalMinScore"
            type="number"
            min={0}
            max={1}
            step={0.05}
            defaultValue={initial.retrievalMinScore}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="contactEmail">Support contact email</Label>
        <Input id="contactEmail" name="contactEmail" type="email" defaultValue={initial.contactEmail ?? ""} />
      </div>

      <Button type="submit" disabled={saving}>
        {saving ? "Saving..." : "Save settings"}
      </Button>
    </form>
  );
}
