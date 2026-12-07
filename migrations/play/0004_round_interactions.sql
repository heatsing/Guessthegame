ALTER TABLE game_rounds ADD COLUMN first_boolean_guess INTEGER
  CHECK (first_boolean_guess IS NULL OR first_boolean_guess IN (0, 1));

ALTER TABLE game_rounds ADD COLUMN spelling_progress_json TEXT
  CHECK (spelling_progress_json IS NULL OR json_valid(spelling_progress_json));
