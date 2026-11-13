import { AppHeader } from "@/components/layout/app-header";
import { studentNav } from "@/config/site";

// Every student page reads the signed-in user's own data, so none of it
// should be statically prerendered at build time.
export const dynamic = "force-dynamic";

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader nav={studentNav} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
