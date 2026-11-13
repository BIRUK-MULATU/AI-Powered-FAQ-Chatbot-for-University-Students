import { auth } from "@/auth";
import { prisma } from "@/lib/database/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ProfileForm } from "@/components/shared/profile-form";

export default async function ProfilePage() {
  const session = await auth();
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: session!.user.id },
    include: { studentProfile: true },
  });

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Your profile</h1>
        <p className="text-muted-foreground">Keep your details up to date.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Account details</CardTitle>
          <CardDescription>{user.email}</CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileForm
            initial={{
              name: user.name,
              studentId: user.studentProfile?.studentId ?? null,
              program: user.studentProfile?.program ?? null,
              yearLevel: user.studentProfile?.yearLevel ?? null,
              phone: user.studentProfile?.phone ?? null,
              bio: user.studentProfile?.bio ?? null,
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
