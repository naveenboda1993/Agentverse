-- =====================================================================
-- Migration: external render workers for video_jobs (2026-12-01)
-- A worker (Kaggle / laptop / RunPod) claims a queued job with a random
-- claim token and must send that token back with every update/upload.
-- =====================================================================
ALTER TABLE video_jobs
  ADD COLUMN claim_token CHAR(36)    NULL AFTER ip_address,
  ADD COLUMN worker_name VARCHAR(60) NULL AFTER claim_token,
  ADD COLUMN claimed_at  DATETIME    NULL AFTER worker_name,
  ADD INDEX idx_video_jobs_claim (claim_token);
