import test from "node:test";
import assert from "node:assert/strict";
import { W } from "../src/words.js";
import { MASTER_N, MASTERED_INT, recordWordResult, wordStatus, levelInfo, pickLearnWord } from "../src/srs.js";
import { pickQuestion, clampLives, maxTier, timeLimit } from "../src/game.js";

test("HSK vocabulary has ~600 clean words with no broken variant/dynasty glosses", () => {
  assert.ok(W.length >= 590, `Expected >= 590 words, got ${W.length}`);
  const byH = new Map(W.map((w) => [w[0], w]));
  assert.equal(byH.get("和")[2], "and");
  assert.equal(byH.get("春")[2], "spring");
  assert.equal(byH.get("夏")[2], "summer");
  assert.equal(byH.get("笑")[2], "to laugh");
  assert.equal(byH.get("拿")[2], "to hold");
  for (const [h, py, m, lvl] of W) {
    assert.ok(h && py && m && [1, 2, 3].includes(lvl), `Invalid entry: ${h}`);
    assert.ok(!m.toLowerCase().includes("variant of"), `Broken variant gloss on ${h}: ${m}`);
    assert.ok(m.length <= 42, `Gloss too long on ${h}: ${m}`);
  }
});

test("SRS requires 12 right in a row to become expert and schedules rare retest", () => {
  const stats = {};
  let q = 0;
  for (let i = 0; i < MASTER_N - 1; i++) {
    q = recordWordResult(stats, q, "你好", true, true);
    assert.equal(wordStatus(stats, "你好"), "learning");
  }
  q = recordWordResult(stats, q, "你好", true, true);
  assert.equal(wordStatus(stats, "你好"), "expert");
  assert.equal(stats["你好"].due, q + MASTERED_INT);

  // Missing resets streak so it returns soon
  q = recordWordResult(stats, q, "你好", false, true);
  assert.equal(stats["你好"].streak, 0);
  assert.equal(stats["你好"].due, q + 2);
});

test("pickLearnWord introduces HSK 1 words before HSK 2/3", () => {
  const stats = {};
  for (let i = 0; i < 20; i++) {
    const w = pickLearnWord(W, stats, 0, null);
    assert.equal(w[3], 1);
  }
});

test("pickQuestion never includes ambiguous distractors sharing hanzi, pinyin, or meaning", () => {
  const state = { mode: "challenge", floor: 15, lastWord: null };
  for (let i = 0; i < 200; i++) {
    const q = pickQuestion({ words: W, state, stats: {}, qcount: 0, missed: {}, audioEnabled: true });
    assert.equal(q.optW.length, 4);
    const displays = new Set(q.optW.map((o) => o[q.field]));
    assert.equal(displays.size, 4, `Duplicate displayed option in question type ${q.t}`);
    const meanings = new Set(q.optW.map((o) => o[2]));
    assert.ok(meanings.size >= 2);
    // No distractor shares the target word's meaning
    for (const o of q.optW) {
      if (o !== q.w) {
        assert.notEqual(o[2], q.w[2], `Distractor ${o[0]} shares meaning "${q.w[2]}" with ${q.w[0]}`);
      }
    }
  }
});

test("Listening-only question type (4) is never picked when audio is disabled", () => {
  const state = { mode: "challenge", floor: 15, lastWord: null };
  for (let i = 0; i < 150; i++) {
    const q = pickQuestion({ words: W, state, stats: {}, qcount: 0, missed: {}, audioEnabled: false });
    assert.notEqual(q.t, 4);
  }
});

test("clampLives prevents negative lives (timeout crash regression test)", () => {
  assert.equal(clampLives(-1), 0);
  assert.equal(clampLives(0), 0);
  assert.equal(clampLives(3), 3);
  assert.equal(clampLives(5), 3);
  assert.equal(maxTier(1), 1);
  assert.equal(maxTier(5), 2);
  assert.equal(maxTier(12), 3);
  assert.ok(timeLimit(50) >= 3.5);
  assert.equal(levelInfo(W, {}, 1).pct, 0);
});
