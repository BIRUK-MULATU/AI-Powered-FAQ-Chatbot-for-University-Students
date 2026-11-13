"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type ProfileFormProps = {
  initial: {
    name: string;
    studentId: string | null;
    program: string | null;
    yearLevel: number | null;
    phone: string | null;
    bio: string | null;
  };
};

export function ProfileForm({ initial }: ProfileFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    const formData = new FormData(event.currentTarget);

    const response = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: formData.get("name"),
        studentId: formData.get("studentId") || null,
        program: formData.get("program") || null,
        yearLevel: formData.get("yearLevel") || null,
        phone: formData.get("phone") || null,
        bio: formData.get("bio") || null,
      }),
    });

    setLoading(false);
    if (!response.ok) {
      toast.error("Could not update your profile");
      return;
    }
    toast.success("Profile updated");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="name">Full name</Label>
          <Input id="name" name="name" defaultValue={initial.name} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="studentId">Student ID</Label>
          <Input id="studentId" name="studentId" defaultValue={initial.studentId ?? ""} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="program">Program</Label>
          <Input id="program" name="program" defaultValue={initial.program ?? ""} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="yearLevel">Year level</Label>
          <Input id="yearLevel" name="yearLevel" type="number" min={1} max={10} defaultValue={initial.yearLevel ?? ""} />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="phone">Phone</Label>
          <Input id="phone" name="phone" defaultValue={initial.phone ?? ""} />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="bio">Bio</Label>
          <Textarea id="bio" name="bio" defaultValue={initial.bio ?? ""} rows={3} />
        </div>
      </div>
      <Button type="submit" disabled={loading}>
        {loading ? "Saving..." : "Save changes"}
      </Button>
    </form>
  );
}
