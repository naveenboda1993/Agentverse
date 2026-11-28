-- =====================================================================
-- Mobile / desktop app API (/api/v1) — token sessions
-- Apply from /setup (each file runs once) or with the mysql client.
-- Safe to re-run: CREATE TABLE IF NOT EXISTS.
-- =====================================================================

-- One row per refresh token. Tokens rotate on every refresh: the old row is
-- marked replaced and a new row joins the same family. Re-using a replaced
-- token revokes the whole family (stolen-token protection).
-- Only the SHA-256 hash of a token is stored, never the token itself.
CREATE TABLE IF NOT EXISTS api_refresh_tokens (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  family_id CHAR(36) NOT NULL,
  subject_type ENUM('student', 'staff') NOT NULL,
  subject_id INT UNSIGNED NOT NULL,
  token_hash CHAR(64) NOT NULL,
  device_name VARCHAR(120) NULL,
  user_agent VARCHAR(255) NULL,
  ip_address VARCHAR(64) NULL,
  expires_at DATETIME NOT NULL,
  last_used_at DATETIME NULL,
  replaced_at DATETIME NULL,
  revoked_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_api_refresh_token_hash (token_hash),
  KEY idx_api_refresh_family (family_id),
  KEY idx_api_refresh_subject (subject_type, subject_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
