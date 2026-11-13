import Link from "next/link";
import { MailCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

// Interface only: no email provider is wired up yet (see DEVELOPMENT_PROGRESS.md),
// so accounts are usable immediately after registration without blocking on this step.
export default function VerifyEmailPage() {
  return (
    <Card>
      <CardHeader className="items-center text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
          <MailCheck className="size-6" />
        </span>
        <CardTitle className="mt-3">Check your email</CardTitle>
        <CardDescription>
          We&apos;ve sent a verification link to your inbox. Verifying your email helps secure your account.
        </CardDescription>
      </CardHeader>
      <CardContent />
      <CardFooter className="flex flex-col gap-3">
        <Button render={<Link href="/dashboard" />} nativeButton={false} className="w-full">
          Continue to dashboard
        </Button>
      </CardFooter>
    </Card>
  );
}
