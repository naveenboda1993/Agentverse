/**
 * Tiny in-process cache for public-site content queries.
 *
 * Public pages are rendered on every request (force-dynamic) so CMS edits
 * show up immediately, but without caching every page view ran several
 * MySQL queries — heavy for shared hosting. Query results are now cached
 * for CONTENT_CACHE_SECONDS (default 60, 0 disables) and the whole cache is
 * cleared as soon as any content table is written (see db.ts), so admins
 * still see their changes instantly.
 *
 * The cache lives in the Node process: perfect for a single `next start`
 * process (Hostinger / VPS). With several instances each keeps its own copy
 * and changes made on another instance appear after at most the TTL.
 */

const TTL_MS = Math.max(0, Number(process.env.CONTENT_CACHE_SECONDS ?? 60)) * 1000;
const MAX_ENTRIES = 500;

type Entry = { value: Promise<unknown>; expires: number };
const store = new Map<string, Entry>();

/** Tables whose changes affect what public pages show. */
const CONTENT_TABLES = new Set([
  "pages",
  "page_sections",
  "post_categories",
  "post_tags",
  "posts",
  "post_tag_relations",
  "educational_articles",
  "case_studies",
  "services",
  "industries",
  "faqs",
  "media",
  "career_jobs",
  "seo_metadata",
  "redirects",
  "settings",
  "courses",
  "course_modules",
  "course_lessons",
  "lesson_resources",
  "quiz_questions",
]);

export function clearContentCache(): void {
  store.clear();
}

/** Called by db.ts after every write; clears the cache when content changed. */
export function noteWrite(sql: string): void {
  if (store.size === 0) return;
  const m = /^\s*(?:INSERT(?:\s+IGNORE)?\s+INTO|REPLACE\s+INTO|UPDATE|DELETE\s+FROM|TRUNCATE(?:\s+TABLE)?)\s+`?(\w+)`?/i.exec(sql);
  // Unknown statement shape → be safe and clear.
  if (!m || CONTENT_TABLES.has(m[1].toLowerCase())) clearContentCache();
}

/** Wraps an async loader so identical calls within the TTL share one DB round-trip. */
export function cached<A extends unknown[], R>(name: string, fn: (...args: A) => Promise<R>) {
  return async (...args: A): Promise<R> => {
    if (TTL_MS === 0) return fn(...args);

    const key = `${name}:${JSON.stringify(args)}`;
    const now = Date.now();
    const hit = store.get(key);
    if (hit && hit.expires > now) {
      // Clone so a caller mutating the result cannot corrupt the cache.
      return structuredClone((await hit.value) as R);
    }

    if (store.size >= MAX_ENTRIES) {
      for (const [k, e] of store) if (e.expires <= now) store.delete(k);
      if (store.size >= MAX_ENTRIES) store.clear();
    }

    const value = fn(...args);
    store.set(key, { value, expires: now + TTL_MS });
    value.catch(() => {
      // Never cache failures.
      if (store.get(key)?.value === value) store.delete(key);
    });
    return structuredClone(await value);
  };
}
