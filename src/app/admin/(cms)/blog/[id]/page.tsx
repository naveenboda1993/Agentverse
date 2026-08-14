import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { query, queryOne } from "@/lib/db";
import { PostForm } from "@/components/admin/PostForm";

export const dynamic = "force-dynamic";

type PostRow = {
  id: number;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  featured_image: string | null;
  category_id: number | null;
  status: string;
  seo_title?: string | null;
  meta_description?: string | null;
};

export default async function EditPostPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;

  const [post, categories] = await Promise.all([
    queryOne<PostRow>(
      `SELECT p.id, p.title, p.slug, p.excerpt, p.content, p.featured_image,
              p.category_id, p.status, seo.seo_title, seo.meta_description
       FROM posts p
       LEFT JOIN seo_metadata seo ON seo.entity_type = 'post' AND seo.entity_id = p.id
       WHERE p.id = ?`,
      [id]
    ),
    query<{ id: number; name: string }>("SELECT id, name FROM post_categories ORDER BY name ASC"),
  ]);

  if (!post) notFound();

  const tagRows = await query<{ name: string }>(
    `SELECT t.name FROM post_tags t
     JOIN post_tag_relations r ON r.tag_id = t.id
     WHERE r.post_id = ?`,
    [id]
  );

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <Link href="/admin/blog" className="text-sm font-medium text-deep hover:underline">
            ← Back to posts
          </Link>
          <h1 className="mt-1 text-2xl font-semibold text-ink">Edit Post</h1>
        </div>
        <Link href={`/blog/${post.slug}`} target="_blank" className="btn-outline text-sm">
          View live
        </Link>
      </div>
      <PostForm
        categories={categories}
        post={{
          id: post.id,
          title: post.title,
          slug: post.slug,
          excerpt: post.excerpt,
          content: post.content,
          featured_image: post.featured_image,
          category_id: post.category_id,
          status: post.status,
          tags: tagRows.map((t) => t.name).join(", "),
          seo_title: post.seo_title,
          meta_description: post.meta_description,
        }}
      />
    </div>
  );
}
