"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Logo } from "@/components/shared/logo";

const SPLIT_LAYOUT_ROUTES = ["/login", "/register"];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  if (SPLIT_LAYOUT_ROUTES.includes(pathname)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30 p-3 sm:p-6">{children}</div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 bg-muted/30 px-4 py-12">
      <Link href="/" className="flex items-center gap-2 font-semibold">
        <Logo size={32} />
        UniAssist AI
      </Link>
      <div className="w-full max-w-sm">{children}</div>
    </div>
  );
}
