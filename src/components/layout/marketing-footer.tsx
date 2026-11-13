import Link from "next/link";

import { Logo } from "@/components/shared/logo";
import { siteConfig } from "@/config/site";

export function MarketingFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-12 sm:px-6 md:flex-row md:justify-between">
        <div className="max-w-sm space-y-3">
          <Link href="/" className="flex items-center gap-2 font-semibold">
            <Logo size={28} />
            {siteConfig.name}
          </Link>
          <p className="text-sm text-muted-foreground">{siteConfig.description}</p>
        </div>

        <div className="grid grid-cols-2 gap-8 text-sm sm:grid-cols-3">
          <div className="space-y-2">
            <p className="font-medium">Product</p>
            <Link href="/#features" className="block text-muted-foreground hover:text-foreground">
              Features
            </Link>
            <Link href="/#how-it-works" className="block text-muted-foreground hover:text-foreground">
              How it works
            </Link>
            <Link href="/faqs" className="block text-muted-foreground hover:text-foreground">
              FAQs
            </Link>
          </div>
          <div className="space-y-2">
            <p className="font-medium">Account</p>
            <Link href="/login" className="block text-muted-foreground hover:text-foreground">
              Log in
            </Link>
            <Link href="/register" className="block text-muted-foreground hover:text-foreground">
              Get started
            </Link>
          </div>
          <div className="space-y-2">
            <p className="font-medium">About</p>
            <span className="block text-muted-foreground">Built for Addis Ababa University</span>
            <span className="block text-muted-foreground">Academic project</span>
          </div>
        </div>
      </div>
      <div className="border-t py-6 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} {siteConfig.name} — Addis Ababa University.
      </div>
    </footer>
  );
}
