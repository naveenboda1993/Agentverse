import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { PostForm } from "@/components/admin/PostForm";

export const dynamic = "force-dynamic";

export default async function NewPostPage() {
  await requireAdmin();
  const categories = await query<{ id: number; name: string }>(
    "SELECT id, name FROM post_categories ORDER BY name ASC"
  );

  return (
    <div>
      <div className="mb-6">
        <Link href="/admin/blog" className="text-sm font-medium text-deep hover:underline">
          ← Back to posts
        </Link>
        <h1 className="mt-1 text-2xl font-semibold text-ink">New Post</h1>
      </div>
      <PostForm categories={categories} />
    </div>
  );
}
