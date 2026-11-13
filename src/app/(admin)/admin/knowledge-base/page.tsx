import { listDocuments } from "@/services/document-service";
import { DocumentUploadForm } from "@/components/admin/document-upload-form";
import { DocumentsTable } from "@/components/admin/documents-table";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export default async function KnowledgeBasePage() {
  const { items, total } = await listDocuments({ page: 1, pageSize: 50 });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Knowledge base</h1>
        <p className="text-muted-foreground">{total} documents power the AI assistant&apos;s answers.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Upload a document</CardTitle>
          <CardDescription>PDF, DOCX or TXT, up to 20MB. Only indexed documents are used by the assistant.</CardDescription>
        </CardHeader>
        <CardContent>
          <DocumentUploadForm />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Documents</CardTitle>
        </CardHeader>
        <CardContent>
          <DocumentsTable documents={items} />
        </CardContent>
      </Card>
    </div>
  );
}
