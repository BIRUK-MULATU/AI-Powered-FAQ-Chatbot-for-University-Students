import Link from "next/link";
import { GraduationCap } from "lucide-react";

import { AuthIllustration } from "@/components/auth/auth-illustration";

export function AuthShell({
  title,
  subtitle,
  quote,
  source,
  children,
}: {
  title: string;
  subtitle: string;
  quote?: string;
  source?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex w-full max-w-4xl overflow-hidden rounded-3xl bg-card shadow-2xl ring-1 ring-border">
      <div className="flex w-full flex-col justify-center gap-7 px-8 py-10 sm:px-12 lg:w-1/2 lg:py-14">
        <Link href="/" className="flex items-center gap-2 text-sm font-semibold">
          <span className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <GraduationCap className="size-4" />
          </span>
          UniAssist AI
        </Link>

        <div className="space-y-1.5">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
          <p className="text-sm text-muted-foreground">{subtitle}</p>
        </div>

        {children}
      </div>

      <div className="relative hidden w-1/2 lg:block">
        <AuthIllustration quote={quote} source={source} />
      </div>
    </div>
  );
}
