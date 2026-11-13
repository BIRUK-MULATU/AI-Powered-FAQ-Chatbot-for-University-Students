import { Users, MessageSquare, FileText, CheckCircle2, ThumbsUp, ThumbsDown, AlertTriangle } from "lucide-react";

import { getAnalyticsOverview } from "@/services/analytics-service";
import { StatCard } from "@/components/dashboard/stat-card";
import { OverviewChart } from "@/components/dashboard/overview-chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function AdminDashboardPage() {
  const overview = await getAnalyticsOverview();

  const chartData = [
    { name: "Students", value: overview.totalStudents },
    { name: "Conversations", value: overview.totalConversations },
    { name: "Questions", value: overview.totalQuestions },
    { name: "Documents", value: overview.totalDocuments },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Registered students" value={overview.totalStudents} icon={Users} />
        <StatCard label="Conversations" value={overview.totalConversations} icon={MessageSquare} />
        <StatCard label="Indexed documents" value={`${overview.totalIndexedDocuments}/${overview.totalDocuments}`} icon={FileText} />
        <StatCard label="Active students (7d)" value={overview.activeStudents7d} icon={CheckCircle2} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Platform activity</CardTitle>
          </CardHeader>
          <CardContent>
            <OverviewChart data={chartData} />
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardContent className="flex items-center justify-between py-4">
              <div className="flex items-center gap-2">
                <ThumbsUp className="size-4 text-primary" />
                <span className="text-sm">Positive feedback</span>
              </div>
              <span className="font-semibold tabular-nums">{overview.feedback.up}</span>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center justify-between py-4">
              <div className="flex items-center gap-2">
                <ThumbsDown className="size-4 text-destructive" />
                <span className="text-sm">Negative feedback</span>
              </div>
              <span className="font-semibold tabular-nums">{overview.feedback.down}</span>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center justify-between py-4">
              <div className="flex items-center gap-2">
                <AlertTriangle className="size-4 text-amber-500" />
                <span className="text-sm">Ungrounded replies</span>
              </div>
              <span className="font-semibold tabular-nums">{overview.ungroundedReplies}</span>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Most common questions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {overview.mostCommonQuestions.length === 0 ? (
              <p className="text-sm text-muted-foreground">Not enough data yet.</p>
            ) : (
              overview.mostCommonQuestions.map((item) => {
                const max = overview.mostCommonQuestions[0]?.count ?? 1;
                return (
                  <div key={item.content} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="truncate pr-2">{item.content}</span>
                      <span className="text-muted-foreground">{item.count}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-muted">
                      <div
                        className="h-1.5 rounded-full bg-primary"
                        style={{ width: `${Math.max((item.count / max) * 100, 4)}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Most popular FAQ categories</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {overview.popularCategories.length === 0 ? (
              <p className="text-sm text-muted-foreground">No FAQ categories yet.</p>
            ) : (
              overview.popularCategories.map((category) => (
                <div key={category.id} className="flex justify-between text-sm">
                  <span>{category.name}</span>
                  <span className="text-muted-foreground">{category.faqCount} FAQs</span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
