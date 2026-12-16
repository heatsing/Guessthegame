-- The inventory token binds a duplicate check to the full bank it examined.
CREATE TABLE daily_catalog (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  version INTEGER NOT NULL
) STRICT;
INSERT INTO daily_catalog VALUES (1, 0);

CREATE TRIGGER daily_question_insert AFTER INSERT ON questions
BEGIN UPDATE daily_catalog SET version = version + 1; END;
CREATE TRIGGER daily_question_update AFTER UPDATE ON questions
BEGIN UPDATE daily_catalog SET version = version + 1; END;
CREATE TRIGGER daily_question_delete AFTER DELETE ON questions
BEGIN UPDATE daily_catalog SET version = version + 1; END;
CREATE TRIGGER daily_revision_insert AFTER INSERT ON question_revisions
BEGIN UPDATE daily_catalog SET version = version + 1; END;
CREATE TRIGGER daily_revision_update AFTER UPDATE ON question_revisions
BEGIN UPDATE daily_catalog SET version = version + 1; END;
CREATE TRIGGER daily_revision_delete AFTER DELETE ON question_revisions
BEGIN UPDATE daily_catalog SET version = version + 1; END;

-- Only the private D1 publisher can stage a reviewed set. Never expose
-- these rows through a public Worker handler.
CREATE TABLE daily_editions (
  day TEXT PRIMARY KEY NOT NULL CHECK (length(day) = 10 AND date(day, '+0 days') IS day),
  digest TEXT NOT NULL CHECK (length(digest) = 64),
  color_hash TEXT NOT NULL CHECK (length(color_hash) = 64),
  catalog_version INTEGER NOT NULL,
  items TEXT NOT NULL CHECK (json_type(items) = 'array' AND json_array_length(items) = 28),
  review TEXT NOT NULL CHECK (json_type(review) = 'object'),
  published_at INTEGER,
  revoked_at INTEGER
) STRICT;

CREATE TABLE daily_slots (
  day TEXT NOT NULL REFERENCES daily_editions(day),
  slot TEXT NOT NULL CHECK (slot GLOB '[MBWL]0[1-7]'),
  item_id TEXT NOT NULL UNIQUE,
  question_id TEXT NOT NULL UNIQUE,
  revision INTEGER NOT NULL,
  content_hash TEXT NOT NULL CHECK (length(content_hash) = 64),
  FOREIGN KEY (question_id, revision) REFERENCES question_revisions(question_id, revision),
  PRIMARY KEY (day, slot)
) STRICT;

CREATE TRIGGER daily_stage_only BEFORE INSERT ON daily_editions
WHEN NEW.published_at IS NOT NULL OR NEW.revoked_at IS NOT NULL
  OR EXISTS (SELECT 1 FROM daily_editions WHERE day = NEW.day)
BEGIN SELECT RAISE(ABORT, 'Invalid initial edition state'); END;

CREATE TRIGGER daily_keep_receipt BEFORE DELETE ON daily_editions
BEGIN SELECT RAISE(ABORT, 'Revoke instead of deleting an edition'); END;

CREATE TRIGGER daily_slot_fixed BEFORE UPDATE ON daily_slots
BEGIN SELECT RAISE(ABORT, 'Slots are final'); END;
CREATE TRIGGER daily_slot_keep BEFORE DELETE ON daily_slots
BEGIN SELECT RAISE(ABORT, 'Slots are final'); END;

CREATE TRIGGER daily_content_fixed BEFORE UPDATE ON question_revisions
WHEN EXISTS (SELECT 1 FROM daily_slots WHERE question_id = OLD.question_id AND revision = OLD.revision)
  AND (NEW.prompt <> OLD.prompt OR NEW.hints_json <> OLD.hints_json
    OR NEW.answer_config_json <> OLD.answer_config_json OR NEW.explanation <> OLD.explanation
    OR NEW.sources_json <> OLD.sources_json OR (OLD.invalidated_at IS NOT NULL AND NEW.invalidated_at IS NOT OLD.invalidated_at))
BEGIN SELECT RAISE(ABORT, 'Published content is final'); END;

CREATE TRIGGER daily_question_fixed BEFORE UPDATE ON questions
WHEN EXISTS (SELECT 1 FROM daily_slots WHERE question_id = OLD.id)
  AND (NEW.game_slug <> OLD.game_slug OR NEW.question_key <> OLD.question_key
    OR NEW.difficulty <> OLD.difficulty OR NEW.published_revision IS NOT OLD.published_revision)
BEGIN SELECT RAISE(ABORT, 'Published question is final'); END;

CREATE TRIGGER daily_fixed_version BEFORE UPDATE ON daily_editions
WHEN NEW.day <> OLD.day OR OLD.revoked_at IS NOT NULL OR
  (OLD.published_at IS NOT NULL AND (
    NEW.published_at IS NOT OLD.published_at OR NEW.items <> OLD.items OR
    NEW.review <> OLD.review OR NEW.digest <> OLD.digest OR
    NEW.catalog_version <> OLD.catalog_version OR NEW.color_hash <> OLD.color_hash))
BEGIN SELECT RAISE(ABORT, 'Edition is final'); END;

-- A single conditional UPDATE publishes the four games. Every insert below
-- is part of that statement. Conflicting keys or slots abort the entire set.
CREATE TRIGGER daily_publish AFTER UPDATE OF published_at ON daily_editions
WHEN OLD.published_at IS NULL AND NEW.published_at IS NOT NULL
BEGIN
  SELECT CASE WHEN NEW.day > date('now', '+8 hours') OR NEW.revoked_at IS NOT NULL
    OR NEW.catalog_version IS NOT (SELECT version FROM daily_catalog WHERE id = 1)
    OR NEW.items <> OLD.items OR NEW.review <> OLD.review OR NEW.digest <> OLD.digest
    OR NEW.catalog_version <> OLD.catalog_version OR NEW.color_hash <> OLD.color_hash
    OR NEW.review ->> 'date' IS NOT NEW.day
    OR NEW.review ->> 'status' IS NOT 'queued'
    OR NEW.review ->> 'deduplication' IS NOT 'passed'
    OR NEW.review ->> 'catalogVersion' IS NOT NEW.catalog_version
    OR NEW.review ->> 'colorHash' IS NOT NEW.color_hash
    OR json_array_length(NEW.review, '$.rows') IS NOT 28
    OR (SELECT count(DISTINCT item.value ->> 'slot')
        FROM json_each(NEW.items) item JOIN json_each(NEW.review, '$.rows') check_row
          ON item.value ->> 'slot' = check_row.value ->> 'slot'
        WHERE item.value ->> 'id' = check_row.value ->> 'id'
          AND item.value ->> 'revision' = check_row.value ->> 'revision'
          AND item.value ->> 'contentHash' = check_row.value ->> 'contentHash'
          AND check_row.value ->> 'status' = 'passed'
          AND (item.value ->> '$.question.gameSlug') = CASE substr(item.value ->> 'slot', 1, 1)
            WHEN 'M' THEN 'guess-the-movie' WHEN 'B' THEN 'guess-the-book'
            WHEN 'W' THEN 'guess-the-word' WHEN 'L' THEN 'yes-or-no' END
    ) <> 28 THEN RAISE(ABORT, 'Stale or incomplete edition') END;

  INSERT INTO questions (id, game_slug, question_key, difficulty, status, revision, published_revision, updated_at)
    SELECT 'edition:' || lower(hex(randomblob(16))), value ->> '$.question.gameSlug', value ->> '$.question.questionKey',
      value ->> '$.question.difficulty', 'published', value ->> 'revision', value ->> 'revision', NEW.published_at
    FROM json_each(NEW.items);

  INSERT INTO question_revisions (question_id, revision, prompt, hints_json, answer_config_json, explanation, sources_json, created_at)
    SELECT q.id, q.revision, i.value ->> '$.question.prompt', i.value -> '$.question.hints',
      i.value -> '$.question.answerConfig', i.value ->> '$.question.explanation', i.value -> '$.question.sources', NEW.published_at
    FROM json_each(NEW.items) i JOIN questions q
      ON q.game_slug = i.value ->> '$.question.gameSlug' AND q.question_key = i.value ->> '$.question.questionKey';

  INSERT INTO daily_slots (day, slot, item_id, question_id, revision, content_hash)
    SELECT NEW.day, i.value ->> 'slot', i.value ->> 'id', q.id, q.revision, i.value ->> 'contentHash'
    FROM json_each(NEW.items) i JOIN questions q
      ON q.game_slug = i.value ->> '$.question.gameSlug' AND q.question_key = i.value ->> '$.question.questionKey';
  SELECT CASE WHEN (SELECT count(*) FROM daily_slots WHERE day = NEW.day) <> 28
    THEN RAISE(ABORT, 'Incomplete daily slots') END;
END;

CREATE TRIGGER daily_withdraw AFTER UPDATE OF revoked_at ON daily_editions
WHEN NEW.revoked_at IS NOT NULL AND OLD.published_at IS NOT NULL
BEGIN
  UPDATE question_revisions SET invalidated_at = NEW.revoked_at
    WHERE (question_id, revision) IN (SELECT question_id, revision FROM daily_slots WHERE day = NEW.day)
      AND invalidated_at IS NULL;
END;

CREATE VIEW active_editions AS
SELECT e.day, e.digest, e.color_hash, e.published_at
FROM daily_editions e
WHERE e.published_at IS NOT NULL AND e.revoked_at IS NULL AND e.day <= date('now', '+8 hours')
  AND 28 = (SELECT count(*) FROM daily_slots s
    JOIN questions q ON q.id = s.question_id AND q.status = 'published' AND q.published_revision = s.revision
    JOIN question_revisions v ON v.question_id = s.question_id AND v.revision = s.revision
    WHERE s.day = e.day AND v.invalidated_at IS NULL);
