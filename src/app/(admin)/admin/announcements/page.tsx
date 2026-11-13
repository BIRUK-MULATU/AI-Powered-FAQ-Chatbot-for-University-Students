import { listAllAnnouncements } from "@/services/announcement-service";
import { AnnouncementManager } from "@/components/admin/announcement-manager";

export default async function AdminAnnouncementsPage() {
  const { items } = await listAllAnnouncements({ page: 1, pageSize: 100 });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Announcements</h1>
        <p className="text-muted-foreground">Published announcements appear on the student dashboard.</p>
      </div>
      <AnnouncementManager initial={items} />
    </div>
  );
}
