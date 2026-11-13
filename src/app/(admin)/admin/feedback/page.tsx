import { ThumbsUp, ThumbsDown } from "lucide-react";

import { listFeedback, feedbackSummary } from "@/services/feedback-service";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { StatCard } from "@/components/dashboard/stat-card";

export default async function AdminFeedbackPage() {
  const [summary, { items }] = await Promise.all([
    feedbackSummary(),
    listFeedback({ page: 1, pageSize: 50 }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Feedback</h1>
        <p className="text-muted-foreground">What students think of UniAssist&apos;s answers.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard label="Positive" value={summary.up} icon={ThumbsUp} />
        <StatCard label="Negative" value={summary.down} icon={ThumbsDown} />
        <StatCard
          label="Satisfaction"
          value={summary.total > 0 ? `${Math.round((summary.up / summary.total) * 100)}%` : "—"}
          icon={ThumbsUp}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent feedback</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Message</TableHead>
                <TableHead>Rating</TableHead>
                <TableHead>Comment</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground">
                    No feedback yet.
                  </TableCell>
                </TableRow>
              ) : (
                items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="text-muted-foreground">{item.user.name}</TableCell>
                    <TableCell className="max-w-sm truncate">{item.message.content}</TableCell>
                    <TableCell>
                      <Badge variant={item.rating === "UP" ? "default" : "destructive"}>{item.rating}</Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{item.comment ?? "—"}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
