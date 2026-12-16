import { getCloudflareContext } from "@opennextjs/cloudflare";

import { dailyDate, dailyRoundLimit, isDailyClueGame } from "../daily";
import { colorView } from "../color/challenge";
import { COLOR_STAGES } from "../color/model";
import { STATISTICS_SQL, type GameStatistics } from "./statistics";
import type { AnswerConfig, PlayResult, PrivateRound, Source, SpellingProgress } from "./types";

type SqlValue = string | number | null;

type StatementResult<T> = {
  results: T[];
  meta: { changes: number };
};

type Statement = {
  bind(...values: SqlValue[]): Statement;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<StatementResult<T>>;
  run(): Promise<StatementResult<unknown>>;
};

export type PlayDatabase = {
  prepare(sql: string): Statement;
  batch<T>(statements: Statement[]): Promise<StatementResult<T>[]>;
};

type RoundRow = {
  id: string;
  version: number;
  hint_count: number;
  result_json: string | null;
  first_boolean_guess: number | null;
  spelling_progress_json: string | null;
  session_id: string | null;
  created_at: number;
  question_id: string;
  game_slug: string;
  revision: number;
  prompt: string;
  hints_json: string;
  answer_config_json: string;
  explanation: string;
  sources_json: string;
};

type SelectionOptions = {
  /** Newest first so the previous question can be avoided when the pool cycles. */
  recentQuestionIds?: string[];
  sessionId?: string;
  topic?: string;
  difficulty?: string;
  prefetch?: boolean;
  dailySeed?: number;
  editionDay?: string;
  afterDailyQuestion?: { id: string; revision: number };
};

const availableQuestions = `
  FROM questions AS q
  JOIN question_revisions AS v
    ON v.question_id = q.id AND v.revision = q.published_revision
  WHERE q.game_slug = ? AND q.status = 'published'
    AND q.id NOT GLOB 'edition:*'
    AND q.published_revision IS NOT NULL AND v.invalidated_at IS NULL
    AND (q.available_at IS NULL OR q.available_at <= ?)
    AND (? IS NULL OR q.topic_slug = ?) AND (? IS NULL OR q.difficulty = ?)
`;

type RoundUpdate = {
  sessionId: string;
  hintCount?: number;
  result?: PlayResult;
  firstBooleanGuess?: boolean;
  spellingProgress?: SpellingProgress;
};

const selectRound = `
  SELECT r.id, r.version, r.hint_count, r.result_json, r.session_id, r.created_at,
         r.first_boolean_guess, r.spelling_progress_json,
         r.question_id, q.game_slug, v.revision, v.prompt, v.hints_json,
         v.answer_config_json, v.explanation, v.sources_json
  FROM game_rounds AS r
  JOIN questions AS q ON q.id = r.question_id
  JOIN question_revisions AS v
    ON v.question_id = r.question_id AND v.revision = r.question_revision
  WHERE q.game_slug = ? AND r.id = ?
    AND (v.invalidated_at IS NULL OR r.result_json IS NOT NULL)
`;

function unpackRound(row: RoundRow): PrivateRound {
  return {
    id: row.id,
    version: row.version,
    hintCount: row.hint_count,
    sessionId: row.session_id,
    createdAt: row.created_at,
    result: row.result_json === null ? null : (JSON.parse(row.result_json) as PlayResult),
    ...(row.first_boolean_guess === null ? {} : { firstBooleanGuess: row.first_boolean_guess === 1 }),
    ...(row.spelling_progress_json === null ? {} : {
      spellingProgress: JSON.parse(row.spelling_progress_json) as SpellingProgress,
    }),
    question: {
      questionId: row.question_id,
      gameSlug: row.game_slug,
      revision: row.revision,
      prompt: row.prompt,
      hints: JSON.parse(row.hints_json) as string[],
      answerConfig: JSON.parse(row.answer_config_json) as AnswerConfig,
      explanation: row.explanation,
      sources: JSON.parse(row.sources_json) as Source[],
    },
  };
}

export class QuestionStore {
  constructor(private readonly db: PlayDatabase) {}

  // Workers and D1 migrations roll out separately. Keep the existing daily
  // selector available on databases that have not installed editions yet.
  private async hasEditions() {
    return !!await this.db.prepare(
      "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'daily_editions'",
    ).first();
  }

  async editionStatus(day: string): Promise<"missing" | "active" | "blocked"> {
    if (day > dailyDate()) return "blocked";
    if (!await this.hasEditions()) return "missing";
    const row = await this.db.prepare(`
      SELECT a.color_hash FROM daily_editions e LEFT JOIN active_editions a ON a.day = e.day
      WHERE e.day = ?
    `).bind(day).first<{ color_hash: string | null }>();
    if (!row) return "missing";
    if (!row.color_hash) return "blocked";
    return await this.matchesPalette(day, row.color_hash) ? "active" : "blocked";
  }

  private async matchesPalette(day: string, expected: string) {
    const targets = Array.from({ length: COLOR_STAGES }, (_, i) => colorView(day, i + 1).leaf);
    const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(targets)));
    const hex = Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, "0")).join("");
    return hex === expected;
  }

  async listEditionDates() {
    if (!await this.hasEditions()) return [];
    const { results } = await this.db.prepare(
      "SELECT day, color_hash FROM active_editions WHERE day < ? ORDER BY day DESC",
    ).bind(dailyDate()).all<{ day: string; color_hash: string }>();
    const valid = await Promise.all(results.map(row => this.matchesPalette(row.day, row.color_hash)));
    return results.filter((_, index) => valid[index]).map(row => row.day);
  }

  async countAvailable(gameSlug: string, { topic, difficulty }: Pick<SelectionOptions, "topic" | "difficulty">) {
    const row = await this.db.prepare(`SELECT COUNT(*) AS count ${availableQuestions}`)
      .bind(gameSlug, Date.now(), topic ?? null, topic ?? null, difficulty ?? null, difficulty ?? null)
      .first<{ count: number }>();
    return row?.count ?? 0;
  }

  async startRound(
    gameSlug: string,
    {
      recentQuestionIds = [],
      sessionId,
      topic,
      difficulty,
      prefetch = false,
      dailySeed,
      editionDay,
      afterDailyQuestion,
    }: SelectionOptions = {},
  ): Promise<PrivateRound | null> {
    const roundId = crypto.randomUUID();
    const now = Date.now();
    const select = this.db.prepare(selectRound).bind(gameSlug, roundId);
    if (editionDay) {
      if (!isDailyClueGame(gameSlug) || editionDay > dailyDate()) return null;
      const insert = this.db.prepare(`
        INSERT INTO game_rounds (id, question_id, question_revision, session_id, created_at, activated_at)
        WITH ordered AS (
          SELECT s.question_id, s.revision,
            lag(s.question_id) OVER sequence AS previous_id,
            lag(s.revision) OVER sequence AS previous_revision
          FROM daily_slots s JOIN active_editions e ON e.day = s.day
          JOIN questions q ON q.id = s.question_id
          WHERE s.day = ? AND q.game_slug = ?
          WINDOW sequence AS (ORDER BY s.slot)
        )
        SELECT ?, question_id, revision, ?, ?, ? FROM ordered
        WHERE previous_id IS ? AND previous_revision IS ?
      `).bind(
        editionDay, gameSlug, roundId, sessionId ?? null, now, sessionId && !prefetch ? now : null,
        afterDailyQuestion?.id ?? null, afterDailyQuestion?.revision ?? null,
      );
      const [, selected] = await this.db.batch<RoundRow>([insert, select]);
      return selected.results[0] ? unpackRound(selected.results[0]) : null;
    }
    // Bound the date-seeded pool BEFORE accounting for history. Only a
    // server-loaded predecessor can advance the cursor, never a client list.
    if (dailySeed !== undefined && isDailyClueGame(gameSlug)) {
      const insert = this.db.prepare(`
        INSERT INTO game_rounds (
          id, question_id, question_revision, session_id, created_at, activated_at
        )
        WITH candidates AS (
          SELECT q.id, v.revision, ((q.rowid * ?) + ?) % 2147483647 AS position
          ${availableQuestions}
          ORDER BY position, q.id LIMIT ${dailyRoundLimit}
        ), ordered AS (
          SELECT id, revision,
            lag(id) OVER slot AS previous_id,
            lag(revision) OVER slot AS previous_revision
          FROM candidates WINDOW slot AS (ORDER BY position, id)
        )
        SELECT ?, id, revision, ?, ?, ? FROM ordered
        WHERE previous_id IS ? AND previous_revision IS ?
      `).bind(
        dailySeed, dailySeed % 65521 * 32743,
        gameSlug, now, topic ?? null, topic ?? null, difficulty ?? null, difficulty ?? null,
        roundId, sessionId ?? null, now, sessionId && !prefetch ? now : null,
        afterDailyQuestion?.id ?? null, afterDailyQuestion?.revision ?? null,
      );
      const [, selected] = await this.db.batch<RoundRow>([insert, select]);
      return selected.results[0] ? unpackRound(selected.results[0]) : null;
    }
    const insert = this.db
      .prepare(`
        INSERT INTO game_rounds (
          id, question_id, question_revision, session_id, created_at, activated_at
        )
        SELECT ?, q.id, v.revision, ?, ?, ?
        ${availableQuestions}
        ORDER BY CASE
          WHEN q.id = ? THEN 2
          WHEN q.id IN (SELECT value FROM json_each(?)) THEN 1
          ELSE 0
        END,
        CASE WHEN ? IS NULL THEN random()
          ELSE ((q.rowid * ?) + ?) % 2147483647 END
        LIMIT 1
      `)
      .bind(
        roundId,
        sessionId ?? null,
        now,
        sessionId && !prefetch ? now : null,
        gameSlug,
        now,
        topic ?? null,
        topic ?? null,
        difficulty ?? null,
        difficulty ?? null,
        recentQuestionIds[0] ?? null,
        JSON.stringify(recentQuestionIds),
        dailySeed ?? null,
        dailySeed ?? null,
        dailySeed ? dailySeed % 65521 * 32743 : null,
      );

    const [, selected] = await this.db.batch<RoundRow>([insert, select]);
    return selected.results[0] ? unpackRound(selected.results[0]) : null;
  }

  async getRound(gameSlug: string, roundId: string): Promise<PrivateRound | null> {
    const row = await this.db.prepare(selectRound).bind(gameSlug, roundId).first<RoundRow>();
    return row ? unpackRound(row) : null;
  }

  async saveRound(round: PrivateRound, update: RoundUpdate): Promise<boolean> {
    const now = Date.now();
    const result = await this.db
      .prepare(`
        UPDATE game_rounds
        SET version = version + 1,
            session_id = COALESCE(session_id, ?),
            activated_at = COALESCE(activated_at, ?),
            hint_count = CASE WHEN result_json IS NOT NULL THEN hint_count ELSE MAX(hint_count, ?) END,
            first_boolean_guess = CASE WHEN result_json IS NULL THEN COALESCE(first_boolean_guess, ?)
                                       ELSE first_boolean_guess END,
            spelling_progress_json = CASE WHEN result_json IS NULL THEN COALESCE(?, spelling_progress_json)
                                           ELSE spelling_progress_json END,
            result_json = COALESCE(result_json, ?),
            settled_at = COALESCE(settled_at, ?)
        WHERE id = ? AND version = ? AND (session_id IS NULL OR session_id = ?)
          AND (result_json IS NOT NULL OR EXISTS (
            SELECT 1 FROM question_revisions AS v
            WHERE v.question_id = game_rounds.question_id
              AND v.revision = game_rounds.question_revision AND v.invalidated_at IS NULL
          ))
      `)
      .bind(
        update.sessionId,
        now,
        update.hintCount ?? round.hintCount,
        update.firstBooleanGuess === undefined ? null : Number(update.firstBooleanGuess),
        update.spellingProgress ? JSON.stringify(update.spellingProgress) : null,
        update.result ? JSON.stringify(update.result) : null,
        update.result ? now : null,
        round.id,
        round.version,
        update.sessionId,
      )
      .run();

    return result.meta.changes === 1;
  }

  async listTopics(gameSlug: string): Promise<{ slug: string; name: string }[]> {
    const result = await this.db
      .prepare(`
        SELECT t.slug, t.name
        FROM topics AS t
        WHERE t.game_slug = ? AND EXISTS (
          SELECT 1
          FROM questions AS q
          JOIN question_revisions AS v
            ON v.question_id = q.id AND v.revision = q.published_revision
          WHERE q.game_slug = t.game_slug AND q.topic_slug = t.slug
            AND q.status = 'published' AND q.published_revision IS NOT NULL
            AND v.invalidated_at IS NULL
            AND (q.available_at IS NULL OR q.available_at <= ?)
        )
        ORDER BY t.name COLLATE NOCASE, t.slug
      `)
      .bind(gameSlug, Date.now())
      .all<{ slug: string; name: string }>();

    return result.results;
  }

  async getStatistics(gameSlug?: string): Promise<GameStatistics[]> {
    const { results } = await this.db.prepare(STATISTICS_SQL).all<GameStatistics>();
    return gameSlug ? results.filter((entry) => entry.gameSlug === gameSlug) : results;
  }
}

export async function getQuestionStore(): Promise<QuestionStore> {
  const { env } = await getCloudflareContext({ async: true });
  if (!env.PLAY_DB) throw new Error("PLAY_DB is not configured");

  return new QuestionStore(env.PLAY_DB);
}
