import Link from "next/link";
import Image from "next/image";
import {
  MessageCircleQuestion,
  FileSearch,
  ShieldCheck,
  Clock,
  BookOpenCheck,
  GraduationCap,
  Building2,
  BarChart3,
  Users,
  ArrowRight,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChatbotDemo } from "@/components/marketing/chatbot-demo";
import { Logo } from "@/components/shared/logo";

const FEATURES = [
  {
    icon: MessageCircleQuestion,
    title: "Instant, grounded answers",
    description: "Students get accurate answers pulled from official university documents, not guesses.",
  },
  {
    icon: FileSearch,
    title: "Source citations",
    description: "Every answer links back to the document, page, and section it came from.",
  },
  {
    icon: ShieldCheck,
    title: "Never fabricates policy",
    description: "If the knowledge base doesn't have the answer, UniAssist says so instead of inventing one.",
  },
  {
    icon: Clock,
    title: "Available 24/7",
    description: "No more waiting for office hours to get a straight answer about deadlines or fees.",
  },
  {
    icon: BookOpenCheck,
    title: "Centralized knowledge base",
    description: "Upload PDFs, Word docs, and FAQs once; the assistant stays in sync automatically.",
  },
  {
    icon: BarChart3,
    title: "Admin analytics",
    description: "See what students are asking, where the knowledge base has gaps, and how satisfied they are.",
  },
];

const STEPS = [
  { step: "01", title: "Upload", description: "Administrators upload policies, handbooks, and FAQs." },
  { step: "02", title: "Index", description: "Documents are chunked and embedded into a searchable knowledge base." },
  { step: "03", title: "Ask", description: "Students ask questions in plain English (or Amharic)." },
  { step: "04", title: "Answer", description: "UniAssist retrieves the relevant passages and answers with citations." },
];

const CATEGORIES = [
  "Admissions & registration",
  "Tuition & financial aid",
  "Academic policies",
  "Housing & campus life",
  "Exams & grading",
  "Student services",
];

const FAQ = [
  {
    q: "How does UniAssist avoid making things up?",
    a: "Every answer is grounded in documents your university uploads. If nothing relevant is found, UniAssist tells the student instead of guessing.",
  },
  {
    q: "Can we use our own branding and FAQs?",
    a: "Yes — administrators manage FAQs, announcements, and the knowledge base from the admin dashboard.",
  },
  {
    q: "Is student data isolated?",
    a: "Each student only ever sees their own conversations and profile; access is enforced on the server for every request.",
  },
];

export default function LandingPage() {
  return (
    <>
      {/* Hero */}
      <section className="relative isolate overflow-hidden border-b">
        <div className="absolute inset-0 -z-10">
          <Image
            src="/images/aau-campus.png"
            alt="The main gate of Addis Ababa University"
            fill
            priority
            sizes="100vw"
            className="animate-kenburns object-cover"
            style={{ objectPosition: "center 28%" }}
          />
          <div className="absolute inset-0 bg-[linear-gradient(100deg,oklch(0.16_0.045_253/0.93)_0%,oklch(0.2_0.05_253/0.78)_40%,oklch(0.28_0.07_253/0.45)_72%,oklch(0.32_0.08_253/0.2)_100%)]" />
        </div>

        <div className="mx-auto grid min-h-[640px] max-w-6xl items-center gap-12 px-4 py-24 sm:px-6 md:grid-cols-2 md:py-32">
          <div className="space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 py-1 pl-1.5 pr-3 text-xs font-medium text-white/90 backdrop-blur-sm">
              <Logo size={18} /> Built for Addis Ababa University
            </span>
            <h1 className="text-4xl font-semibold tracking-tight text-white drop-shadow-sm sm:text-5xl">
              Answers AAU students actually trust, 24/7.
            </h1>
            <p className="max-w-lg text-lg text-white/85">
              UniAssist AI turns Addis Ababa University&apos;s policies, handbooks, and FAQs into an always-on
              assistant that answers questions accurately — and says so when it doesn&apos;t know.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button size="lg" render={<Link href="/register" />} nativeButton={false}>
                Get started <ArrowRight className="size-4" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                render={<Link href="/login" />}
                nativeButton={false}
                className="border-white/40 bg-white/5 text-white hover:bg-white/15 hover:text-white"
              >
                Log in
              </Button>
            </div>
          </div>
          <div className="flex justify-center md:justify-end">
            <ChatbotDemo />
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-6xl py-20">
        <div className="mx-auto max-w-2xl px-4 text-center sm:px-6">
          <h2 className="text-3xl font-semibold tracking-tight">Everything a university support desk needs</h2>
          <p className="mt-3 text-muted-foreground">
            Built specifically for the way students ask questions and the way universities manage information.
          </p>
        </div>
        <div className="mt-12 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
          <div className="flex w-max animate-marquee gap-6">
            {[...FEATURES, ...FEATURES].map((feature, index) => (
              <Card key={`${feature.title}-${index}`} className="w-72 shrink-0 border-muted sm:w-80">
                <CardHeader>
                  <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <feature.icon className="size-5" />
                  </span>
                  <CardTitle className="mt-3">{feature.title}</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">{feature.description}</CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="border-t bg-muted/30 py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-semibold tracking-tight">How it works</h2>
            <p className="mt-3 text-muted-foreground">From document upload to a cited answer, in four steps.</p>
          </div>
          <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step) => (
              <div key={step.step} className="space-y-2">
                <span className="text-3xl font-semibold text-primary/40">{step.step}</span>
                <h3 className="font-medium">{step.title}</h3>
                <p className="text-sm text-muted-foreground">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Support categories */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-semibold tracking-tight">Covers every kind of student question</h2>
        </div>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          {CATEGORIES.map((category) => (
            <span key={category} className="rounded-full border bg-card px-4 py-2 text-sm">
              {category}
            </span>
          ))}
        </div>
      </section>

      {/* Benefits */}
      <section className="border-t bg-muted/30 py-20">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <GraduationCap className="size-5" />
              </span>
              <CardTitle className="mt-3">For students</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              <p>Get a straight answer at 2am before a deadline instead of waiting for office hours.</p>
              <p>See exactly which document and page an answer came from.</p>
              <p>Browse FAQs and announcements without digging through a portal.</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Building2 className="size-5" />
              </span>
              <CardTitle className="mt-3">For administrators</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              <p>Upload a policy once; every future question is answered consistently from it.</p>
              <p>See which questions go unanswered and close knowledge-base gaps.</p>
              <p>Manage FAQs, announcements, and student accounts from one dashboard.</p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
        <h2 className="text-center text-3xl font-semibold tracking-tight">Frequently asked questions</h2>
        <div className="mt-10 space-y-6">
          {FAQ.map((item) => (
            <div key={item.q} className="rounded-xl border p-5">
              <p className="font-medium">{item.q}</p>
              <p className="mt-2 text-sm text-muted-foreground">{item.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="border-t">
        <div className="mx-auto flex max-w-4xl flex-col items-center gap-6 px-4 py-20 text-center sm:px-6">
          <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Users className="size-6" />
          </span>
          <h2 className="text-3xl font-semibold tracking-tight">Ready to give your students a better answer?</h2>
          <p className="max-w-lg text-muted-foreground">
            Create an account, upload your first document, and see UniAssist answer real questions in minutes.
          </p>
          <Button size="lg" render={<Link href="/register" />} nativeButton={false}>
            Get started for free <ArrowRight className="size-4" />
          </Button>
        </div>
      </section>
    </>
  );
}
