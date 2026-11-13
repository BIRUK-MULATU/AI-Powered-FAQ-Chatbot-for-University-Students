import Link from "next/link";
import { Search } from "lucide-react";

import { listFaqCategories, listPublishedFaqs } from "@/services/faq-service";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export default async function FaqsPage({
  searchParams,
}: {
  searchParams: Promise<{ categoryId?: string; search?: string }>;
}) {
  const { categoryId, search } = await searchParams;
  const [categories, faqs] = await Promise.all([listFaqCategories(), listPublishedFaqs({ categoryId, search })]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Frequently asked questions</h1>
        <p className="text-muted-foreground">Browse answers without starting a chat.</p>
      </div>

      <form className="flex gap-2" action="/faqs">
        {categoryId && <input type="hidden" name="categoryId" value={categoryId} />}
        <Input name="search" defaultValue={search} placeholder="Search FAQs..." className="max-w-sm" />
        <Button type="submit" size="icon" variant="outline" aria-label="Search">
          <Search className="size-4" />
        </Button>
      </form>

      <div className="flex flex-wrap gap-2">
        <Link href="/faqs">
          <Badge variant={!categoryId ? "default" : "secondary"}>All</Badge>
        </Link>
        {categories.map((category) => (
          <Link key={category.id} href={`/faqs?categoryId=${category.id}`}>
            <Badge variant={categoryId === category.id ? "default" : "secondary"}>{category.name}</Badge>
          </Link>
        ))}
      </div>

      {faqs.length === 0 ? (
        <p className="text-muted-foreground">No FAQs found. Try a different search or category.</p>
      ) : (
        <Accordion multiple className="divide-y rounded-lg border">
          {faqs.map((faq) => (
            <AccordionItem key={faq.id} value={faq.id} className="px-4">
              <AccordionTrigger>{faq.question}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground whitespace-pre-wrap">{faq.answer}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      )}
    </div>
  );
}
