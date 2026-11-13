"use client";

import { useState } from "react";
import { toast } from "sonner";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";

type Student = {
  id: string;
  name: string;
  email: string;
  isActive: boolean;
  createdAt: Date | string;
  studentProfile: { studentId: string | null; program: string | null; yearLevel: number | null } | null;
};

export function StudentsTable({ students }: { students: Student[] }) {
  const [rows, setRows] = useState(students);

  async function toggleActive(id: string, isActive: boolean) {
    setRows((prev) => prev.map((row) => (row.id === id ? { ...row, isActive } : row)));
    const response = await fetch(`/api/admin/students/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive }),
    });
    if (!response.ok) {
      toast.error("Could not update student");
      setRows((prev) => prev.map((row) => (row.id === id ? { ...row, isActive: !isActive } : row)));
    }
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Email</TableHead>
          <TableHead>Program</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Active</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.length === 0 ? (
          <TableRow>
            <TableCell colSpan={5} className="text-center text-muted-foreground">
              No students found.
            </TableCell>
          </TableRow>
        ) : (
          rows.map((student) => (
            <TableRow key={student.id}>
              <TableCell className="font-medium">{student.name}</TableCell>
              <TableCell className="text-muted-foreground">{student.email}</TableCell>
              <TableCell className="text-muted-foreground">
                {student.studentProfile?.program ?? "—"}
                {student.studentProfile?.yearLevel ? ` · Year ${student.studentProfile.yearLevel}` : ""}
              </TableCell>
              <TableCell>
                <Badge variant={student.isActive ? "default" : "secondary"}>
                  {student.isActive ? "Active" : "Disabled"}
                </Badge>
              </TableCell>
              <TableCell className="text-right">
                <Switch
                  checked={student.isActive}
                  onCheckedChange={(checked) => void toggleActive(student.id, checked)}
                />
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}
