"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

type PostFormProps = {
  categories: { id: number; name: string }[];
  post?: {
    id: number;
    title: string;
    slug: string;
    excerpt: string | null;
    content: string;
    featured_image: string | null;
    category_id: number | null;
    status: string;
    tags: string;
    seo_title?: string | null;
    meta_description?: string | null;
  };
};

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export function PostForm({ categories, post }: PostFormProps) {
  const router = useRouter();
  const [title, setTitle] = useState(post?.title ?? "");
  const [slug, setSlug] = useState(post?.slug ?? "");
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? "");
  const [content, setContent] = useState(post?.content ?? "");
  const [category_id, setCategoryId] = useState<number | "">(post?.category_id ?? "");
  const [tags, setTags] = useState(post?.tags ?? "");
  const [status, setStatus] = useState(post?.status ?? "draft");
  const [featured_image, setFeaturedImage] = useState(post?.featured_image ?? "");
  const [seo_title, setSeoTitle] = useState(post?.seo_title ?? "");
  const [meta_description, setMetaDescription] = useState(post?.meta_description ?? "");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const preview = content.length > 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch(post ? `/api/admin/posts/${post.id}` : "/api/admin/posts", {
        method: post ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          slug,
          excerpt,
          content,
          category_id: category_id || undefined,
          tags,
          status,
          featured_image,
          seo_title,
          meta_description,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save post");
        setLoading(false);
        return;
      }
      router.push("/admin/blog");
      router.refresh();
    } catch {
      setError("Could not reach the server");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-4">
        <div className="card p-5">
          <label className="label">Title</label>
          <input
            className="input"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (!post) setSlug(slugify(e.target.value));
            }}
            placeholder="Post title"
            required
          />
        </div>

        <div className="card p-5">
          <label className="label">Content (Markdown)</label>
          <textarea
            className="textarea min-h-80"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write your post in Markdown…"
            required
          />
        </div>

        <div className="card p-5">
          <label className="label">Excerpt</label>
          <textarea
            className="textarea min-h-20"
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            placeholder="Short summary shown on the blog listing"
          />
        </div>
      </div>

      <div className="space-y-4">
        <div className="card p-5">
          <label className="label">Slug</label>
          <input
            className="input"
            value={slug}
            onChange={(e) => setSlug(slugify(e.target.value))}
            placeholder="my-post-slug"
            required
          />
        </div>

        <div className="card p-5">
          <label className="label">Status</label>
          <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="scheduled">Scheduled</option>
          </select>
        </div>

        <div className="card p-5">
          <label className="label">Category</label>
          <select
            className="select"
            value={category_id}
            onChange={(e) => setCategoryId(e.target.value ? Number(e.target.value) : "")}
          >
            <option value="">— None —</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="card p-5">
          <label className="label">Tags (comma separated)</label>
          <input
            className="input"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="AI Agents, Automation"
          />
        </div>

        <div className="card p-5">
          <label className="label">Featured image URL</label>
          <input
            className="input"
            value={featured_image}
            onChange={(e) => setFeaturedImage(e.target.value)}
            placeholder="/uploads/media/…"
          />
          <p className="mt-2 text-xs text-muted">
            Upload files in the{" "}
            <button
              type="button"
              onClick={() => router.push("/admin/media")}
              className="font-medium text-deep hover:underline"
            >
              Media Library
            </button>
          </p>
        </div>

        <div className="card p-5">
          <label className="label">SEO title</label>
          <input
            className="input"
            value={seo_title}
            onChange={(e) => setSeoTitle(e.target.value)}
            placeholder="Defaults to post title"
          />
          <label className="label mt-4">Meta description</label>
          <textarea
            className="textarea min-h-20"
            value={meta_description}
            onChange={(e) => setMetaDescription(e.target.value)}
            placeholder="Defaults to excerpt"
          />
        </div>

        {error && (
          <p className="rounded-lg bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-600">
            {error}
          </p>
        )}

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={loading}
            className="btn-primary flex-1 disabled:opacity-60"
          >
            {loading ? "Saving…" : post ? "Save changes" : "Create post"}
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            className="btn-outline disabled:opacity-60"
          >
            Cancel
          </button>
        </div>
      </div>

      <div className="lg:col-span-2">
        <details className="card p-5" open={!preview}>
          <summary className="cursor-pointer text-sm font-semibold text-ink">Live preview</summary>
          {preview ? (
            <div className="prose-av mt-4">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
            </div>
          ) : (
            <p className="mt-4 text-sm text-muted">Start writing to see the preview.</p>
          )}
        </details>
      </div>
    </form>
  );
}
