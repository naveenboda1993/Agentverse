import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { MediaManager } from "@/components/admin/MediaManager";
import type { MediaItem } from "@/components/admin/MediaManager";

export const dynamic = "force-dynamic";

export default async function AdminMediaPage() {
  await requireAdmin();
  const media = await query<MediaItem>("SELECT * FROM media ORDER BY id DESC LIMIT 200");
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-ink">Media Library</h1>
        <p className="mt-1 text-sm text-muted">
          Upload images, copy the URL, and use it in posts and pages
        </p>
      </div>
      <MediaManager initialMedia={media} />
    </div>
  );
}
