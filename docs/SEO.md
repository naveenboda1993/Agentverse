# SEO guide

## How SEO is implemented

| Piece | Where | Notes |
|---|---|---|
| `<title>` + meta description | `buildMetadata()` in `src/lib/seo.ts`; default from `siteConfig` | Every page sets a unique title/description |
| Canonical + OG/Twitter tags | `buildMetadata()` | Driven by `NEXT_PUBLIC_SITE_URL` |
| JSON-LD structured data | `src/lib/schema.tsx` | Organization, WebSite, Breadcrumb, Service, Product/FAQ, Article, JobPosting |
| `sitemap.xml` | `src/app/(site)/sitemap.ts` | Auto-generated from MySQL (services, industries, posts, learn articles, case studies) |
| `robots.txt` | `src/app/(site)/robots.ts` | Allows public pages, disallows `/admin` |

## Per-page overrides

- **Posts**: set *SEO title* and *Meta description* in the post editor. Fallbacks: title, then excerpt.
- **Services / industries**: optional `seo_title` / `meta_description` in the `seo_metadata` table (joined in `getPublishedServices` / `getPublishedIndustries`).
- Every public page passes a `description` and `path` to `buildMetadata` so canonical URLs and OG tags stay consistent.

## Keywords and copy

- Primary: AI Agents, AI Assistants, Generative AI, Agentic AI, Business Automation, AI Workflow Automation, Custom AI Solutions, AI Integration, Enterprise Software.
- Each service page targets its own term (`/services/ai-agents`, `/services/business-automation`, …) and each industry page targets `<industry> + AI` (`/industries/finance`, …).
- Keep titles under ~60 characters and meta descriptions under ~160 characters.

## After publishing

1. Submit the sitemap in Google Search Console: `https://<domain>/sitemap.xml`.
2. Request indexing for the homepage and key service pages.
3. Share posts on LinkedIn / X — the social share buttons are built into every blog post.
4. In search console, monitor *sitemap* + *index coverage* for pages returning 404 (e.g. renamed slugs). Use the `redirects` table (or Next `redirects()` in `next.config.mjs`) to map old URLs.

## Structured data highlights

- **Organization** (homepage): name, URL, email, logo, social profiles, contact point.
- **WebSite** with SearchAction (homepage).
- **Article** (`/blog/[slug]`): headline, author, published/modified dates, image.
- **FAQPage** (`/faq` and industry pages): question + answer pairs pulled live from the `faqs` table.
- **Service** (`/services/[slug]`) and **JobPosting** (`/careers`) enrich rich-result eligibility.

## Analytics

Enable via env vars (see [ENV.md](ENV.md)): `NEXT_PUBLIC_GA_ID`, `NEXT_PUBLIC_CLARITY_ID`, or `NEXT_PUBLIC_PLAUSIBLE_DOMAIN`. Any combination can be active. Scripts are injected in the `(site)` layout only — never on the admin panel.
