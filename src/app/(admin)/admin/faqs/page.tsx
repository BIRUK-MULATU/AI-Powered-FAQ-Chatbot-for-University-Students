import { listAllFaqs, listFaqCategories } from "@/services/faq-service";
import { FaqManager } from "@/components/admin/faq-manager";

export default async function AdminFaqsPage() {
  const [{ items }, categories] = await Promise.all([listAllFaqs({ page: 1, pageSize: 100 }), listFaqCategories()]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">FAQs</h1>
        <p className="text-muted-foreground">Manage the FAQs students can browse directly.</p>
      </div>
      <FaqManager initialFaqs={items} categories={categories} />
    </div>
  );
}
