-- =====================================================================
-- Migration: text-to-video jobs (2026-11-30)
-- Used by /api/video/* (AgentVerse Video Studio, video.agentverseai.in)
-- =====================================================================
CREATE TABLE IF NOT EXISTS video_jobs (
  id            CHAR(36)     NOT NULL PRIMARY KEY,
  prompt        TEXT         NOT NULL,
  settings      JSON         NOT NULL,
  status        ENUM('queued','running','done','failed') NOT NULL DEFAULT 'queued',
  step          VARCHAR(20)  NOT NULL DEFAULT 'render',
  message       VARCHAR(255) NULL,
  error         TEXT         NULL,
  video_file    VARCHAR(80)  NULL,
  seed          BIGINT       NULL,
  ip_address    VARCHAR(45)  NULL,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_video_jobs_status (status),
  INDEX idx_video_jobs_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
