import { Search } from "lucide-react";

import { listStudents } from "@/services/student-service";
import { StudentsTable } from "@/components/admin/students-table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function AdminStudentsPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string }>;
}) {
  const { search } = await searchParams;
  const { items, total } = await listStudents({ page: 1, pageSize: 50, search });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Students</h1>
        <p className="text-muted-foreground">{total} registered students.</p>
      </div>

      <form className="flex gap-2" action="/admin/students">
        <Input name="search" defaultValue={search} placeholder="Search by name or email..." className="max-w-sm" />
        <Button type="submit" size="icon" variant="outline" aria-label="Search">
          <Search className="size-4" />
        </Button>
      </form>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">All students</CardTitle>
        </CardHeader>
        <CardContent>
          <StudentsTable students={items} />
        </CardContent>
      </Card>
    </div>
  );
}
