import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { formatDate } from "@/lib/db";
import { DeletePostButton } from "@/components/admin/DeletePostButton";

export const dynamic = "force-dynamic";

type PostRow = {
  id: number;
  title: string;
  slug: string;
  status: string;
  is_featured: number;
  published_at: string | null;
  updated_at: string | null;
  category: string | null;
  author: string | null;
};

export default async function AdminBlogPage() {
  await requireAdmin();

  const posts = await query<PostRow>(
    `SELECT p.id, p.title, p.slug, p.status, p.is_featured, p.published_at, p.updated_at,
            c.name AS category, u.name AS author
     FROM posts p
     LEFT JOIN post_categories c ON c.id = p.category_id
     LEFT JOIN users u ON u.id = p.author_id
     ORDER BY p.id DESC`
  );

  return (
    <div>
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Blog Posts</h1>
          <p className="mt-1 text-sm text-muted">{posts.length} posts</p>
        </div>
        <Link href="/admin/blog/new" className="btn-primary">
          + New post
        </Link>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Title</th>
              <th>Status</th>
              <th>Category</th>
              <th>Author</th>
              <th>Published</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {posts.length === 0 && (
              <tr>
                <td colSpan={6} className="py-10 text-center text-sm text-muted">
                  No posts yet. Create your first post.
                </td>
              </tr>
            )}
            {posts.map((p) => (
              <tr key={p.id}>
                <td className="max-w-72">
                  <p className="truncate font-medium text-ink">{p.title}</p>
                  <p className="truncate text-xs text-muted">/{p.slug}</p>
                </td>
                <td>
                  <span
                    className={`badge ${
                      p.status === "published"
                        ? "bg-green-50 text-green-700"
                        : p.status === "draft"
                          ? "bg-amber-50 text-amber-700"
                          : "bg-blue-50 text-blue-700"
                    }`}
                  >
                    {p.status}
                    {p.is_featured ? " ★" : ""}
                  </span>
                </td>
                <td className="text-muted">{p.category || "—"}</td>
                <td className="text-muted">{p.author || "—"}</td>
                <td className="text-muted">
                  {p.status === "published" ? formatDate(p.published_at) : "—"}
                </td>
                <td>
                  <div className="flex justify-end gap-2">
                    <Link
                      href={`/blog/${p.slug}`}
                      target="_blank"
                      className="rounded-lg px-2.5 py-1 text-xs font-medium text-deep hover:bg-mist"
                    >
                      View
                    </Link>
                    <Link
                      href={`/admin/blog/${p.id}`}
                      className="rounded-lg px-2.5 py-1 text-xs font-medium text-deep hover:bg-mist"
                    >
                      Edit
                    </Link>
                    <DeletePostButton id={p.id} title={p.title} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
