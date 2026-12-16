CREATE TABLE daily_permits (
  payload_sha256 TEXT PRIMARY KEY NOT NULL CHECK (length(payload_sha256) = 64 AND payload_sha256 NOT GLOB '*[^0-9a-f]*'),
  day TEXT NOT NULL CHECK (length(day) = 10 AND date(day, '+0 days') IS day),
  catalog_version INTEGER NOT NULL CHECK (catalog_version >= 0),
  issued_at INTEGER NOT NULL DEFAULT (unixepoch()),
  expires_at INTEGER NOT NULL CHECK (expires_at > issued_at AND expires_at <= issued_at + 900),
  revoked_at INTEGER,
  used_at INTEGER CHECK (used_at IS NULL OR used_at BETWEEN issued_at AND expires_at)
) STRICT;

CREATE TRIGGER daily_permit_fixed BEFORE UPDATE ON daily_permits
WHEN NEW.payload_sha256 <> OLD.payload_sha256 OR NEW.day <> OLD.day OR NEW.catalog_version <> OLD.catalog_version
  OR NEW.issued_at <> OLD.issued_at OR NEW.expires_at <> OLD.expires_at
  OR OLD.used_at IS NOT NULL OR OLD.revoked_at IS NOT NULL
BEGIN SELECT RAISE(ABORT, 'Permit is final'); END;

CREATE TRIGGER daily_permit_once BEFORE INSERT ON daily_permits
WHEN EXISTS (SELECT 1 FROM daily_permits WHERE payload_sha256 = NEW.payload_sha256
  OR (day = NEW.day AND revoked_at IS NULL AND expires_at >= unixepoch()))
BEGIN SELECT RAISE(ABORT, 'Duplicate permit'); END;

CREATE TRIGGER daily_permit_keep BEFORE DELETE ON daily_permits
BEGIN SELECT RAISE(ABORT, 'Revoke instead of deleting a permit'); END;
