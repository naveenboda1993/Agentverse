-- =====================================================================
-- Mobile app enquiries: record where each lead came from.
-- Apply once from /setup (or the mysql client). Existing rows become 'website'.
-- Until this runs, mobile enquiries are still saved, just without a source.
-- =====================================================================

ALTER TABLE contact_submissions
  ADD COLUMN source VARCHAR(30) NOT NULL DEFAULT 'website' AFTER timeline,
  ADD KEY idx_contacts_source (source);
