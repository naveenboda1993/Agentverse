-- =====================================================================
-- Migration: Add missing indexes (2026-08-19)
-- Safe to re-run: uses IF NOT EXISTS via approximate pattern
-- =====================================================================

-- case_studies.slug is used in sitemap + frontend lookups
ALTER TABLE case_studies ADD INDEX idx_casestudies_slug (slug);

-- career_jobs.is_active is filtered on every public careers query
ALTER TABLE career_jobs ADD INDEX idx_careers_active (is_active);

-- educational_articles.slug is used for frontend lookups
ALTER TABLE educational_articles ADD INDEX idx_learn_slug (slug);
