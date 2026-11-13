"use client";

import { usePathname } from "next/navigation";

import { ThemeToggle } from "@/components/shared/theme-toggle";
import { UserMenu } from "@/components/layout/user-menu";
import { adminNav } from "@/config/site";

export function AdminTopbar() {
  const pathname = usePathname();
  const current = adminNav.find((item) => pathname === item.href || pathname?.startsWith(`${item.href}/`));

  return (
    <header className="flex h-16 items-center justify-between border-b px-6">
      <h2 className="font-medium">{current?.label ?? "Admin"}</h2>
      <div className="flex items-center gap-2">
        <ThemeToggle />
        <UserMenu />
      </div>
    </header>
  );
}
