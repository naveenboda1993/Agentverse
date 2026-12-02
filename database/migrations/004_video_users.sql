-- =====================================================================
-- Migration: video users + admin-assigned render providers (2026-12-01)
--   * "video" role: can sign in to video.agentverseai.in only (no CMS)
--   * each job belongs to a user; new jobs wait as 'pending' until an
--     admin assigns a provider (huggingface / kaggle / …)
-- Run once in phpMyAdmin on the agentverse database.
-- =====================================================================
INSERT INTO roles (name, slug, description)
SELECT 'Video Creator', 'video', 'Can sign in to video.agentverseai.in and create videos (no CMS access)' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM roles WHERE slug = 'video');

ALTER TABLE video_jobs
  MODIFY status ENUM('pending','queued','running','done','failed') NOT NULL DEFAULT 'pending',
  ADD COLUMN user_id     INT UNSIGNED NULL AFTER id,
  ADD COLUMN provider    VARCHAR(20)  NULL AFTER status,
  ADD COLUMN assigned_by INT UNSIGNED NULL AFTER provider,
  ADD COLUMN assigned_at DATETIME     NULL AFTER assigned_by,
  ADD COLUMN seen_at     DATETIME     NULL AFTER video_file,
  ADD INDEX idx_video_jobs_user (user_id, created_at),
  ADD INDEX idx_video_jobs_provider (provider, status);
