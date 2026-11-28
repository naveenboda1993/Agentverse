-- =====================================================================
-- App notifications and releases (mobile + desktop).
-- Apply once from /setup (or the mysql client). Safe to re-run.
--   app_devices        Expo push tokens from the mobile app (no sign-in)
--   app_notifications  Notifications sent from Admin → Apps
--   app_config         Minimum / latest versions and store links
-- =====================================================================

CREATE TABLE IF NOT EXISTS app_devices (
  id INT AUTO_INCREMENT PRIMARY KEY,
  push_token VARCHAR(255) NOT NULL,
  platform VARCHAR(16) NOT NULL,
  app_version VARCHAR(32) DEFAULT NULL,
  device_name VARCHAR(120) DEFAULT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  last_seen_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_app_devices_token (push_token),
  KEY idx_app_devices_active (is_active, platform)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS app_notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(80) NOT NULL,
  body VARCHAR(240) NOT NULL,
  link_path VARCHAR(255) DEFAULT NULL,
  audience VARCHAR(16) NOT NULL DEFAULT 'all',
  status VARCHAR(16) NOT NULL DEFAULT 'sending',
  sent_count INT NOT NULL DEFAULT 0,
  failed_count INT NOT NULL DEFAULT 0,
  error_message VARCHAR(255) DEFAULT NULL,
  created_by INT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  sent_at TIMESTAMP NULL DEFAULT NULL,
  KEY idx_app_notifications_feed (status, audience, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS app_config (
  config_key VARCHAR(64) PRIMARY KEY,
  config_value VARCHAR(500) NOT NULL DEFAULT '',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO app_config (config_key, config_value) VALUES
  ('android_min_version', '1.0.0'),
  ('android_latest_version', '1.0.0'),
  ('android_update_url', 'https://play.google.com/store/apps/details?id=in.agentverseai.app'),
  ('ios_min_version', '1.0.0'),
  ('ios_latest_version', '1.0.0'),
  ('ios_update_url', 'https://apps.apple.com/app/agentverse'),
  ('desktop_min_version', '1.0.0'),
  ('desktop_latest_version', '1.0.0'),
  ('desktop_update_url', 'https://agentverseai.in/downloads/desktop');
