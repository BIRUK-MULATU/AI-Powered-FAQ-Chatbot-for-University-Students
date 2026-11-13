import { getChatbotConfig } from "@/services/settings-service";
import { SettingsForm } from "@/components/admin/settings-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function AdminSettingsPage() {
  const config = await getChatbotConfig();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">Configure how the AI assistant behaves.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Chatbot configuration</CardTitle>
        </CardHeader>
        <CardContent>
          <SettingsForm initial={config} />
        </CardContent>
      </Card>
    </div>
  );
}
