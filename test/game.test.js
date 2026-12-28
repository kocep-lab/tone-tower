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
  assert.deepEqual(byH.get("读").slice(1, 3), ["dú", "to read"]);
  assert.deepEqual(byH.get("听").slice(1, 3), ["tīng", "to listen"]);
  assert.deepEqual(byH.get("鸟").slice(1, 3), ["niǎo", "bird"]);
  assert.deepEqual(byH.get("离").slice(1, 3), ["lí", "away from"]);
  assert.deepEqual(byH.get("便宜").slice(1, 3), ["pián yi", "cheap; inexpensive"]);
  assert.deepEqual(byH.get("告诉").slice(1, 3), ["gào su", "to tell"]);
  assert.deepEqual(byH.get("药").slice(1, 3), ["yào", "medicine"]);
  assert.deepEqual(byH.get("云").slice(1, 3), ["yún", "cloud"]);
  assert.deepEqual(byH.get("东西").slice(1, 3), ["dōng xi", "thing; stuff"]);
  const seenMeanings = new Set();
  for (const [h, py, m, lvl] of W) {
    assert.ok(h && py && m && [1, 2, 3].includes(lvl), `Invalid entry: ${h}`);
    assert.ok(!m.toLowerCase().includes("variant of"), `Broken variant gloss on ${h}: ${m}`);
    assert.ok(m.length <= 42, `Gloss too long on ${h}: ${m}`);
    assert.ok(!seenMeanings.has(m), `Duplicate English meaning "${m}" on ${h}`);
    seenMeanings.add(m);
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

import { ACHIEVEMENTS, evaluateAchievements, detectRunCallouts } from "../src/achievements.js";

test("evaluateAchievements unlocks badges once and persists across calls", () => {
  assert.equal(ACHIEVEMENTS.length, 12);
  const unlocked = {};
  const first = evaluateAchievements(unlocked, {
    streak: 10,
    fastStreak: 5,
    floor: 5,
    score: 2600,
    mode: "challenge",
    masteredCount: 1,
    runEnded: false,
  });
  assert.deepEqual(
    first.map((a) => a.id),
    ["streak_10", "speed_5", "floor_5", "score_2500", "master_1"]
  );

  // Calling again with same stats does not re-trigger already unlocked badges
  const second = evaluateAchievements(unlocked, {
    streak: 10,
    fastStreak: 5,
    floor: 5,
    score: 2600,
    mode: "challenge",
    masteredCount: 1,
    runEnded: true,
  });
  assert.deepEqual(
    second.map((a) => a.id),
    ["first_climb"]
  );
});

test("detectRunCallouts fires new high score once per run, 10-in-a-row streaks, and tier unlocks", () => {
  const state = {
    mode: "challenge",
    score: 1500,
    floor: 5,
    streak: 10,
    fastStreak: 3,
    notifiedHighScore: false,
    notifiedHighFloor: false,
  };
  const evs = detectRunCallouts({
    state,
    prevBestScore: 1200,
    prevBestFloor: 4,
    justFlooredUp: true,
    justMasteredWord: ["你好", "nǐ hǎo", "hello", 1],
  });
  const kinds = evs.map((e) => e.kind);
  assert.ok(kinds.includes("record"), "Should emit new record callout");
  assert.ok(kinds.includes("streak"), "Should emit 10-in-a-row streak callout");
  assert.ok(kinds.includes("master"), "Should emit word mastered callout");
  assert.ok(kinds.includes("speed"), "Should emit speed combo callout");
  assert.ok(kinds.includes("floor"), "Should emit floor 5 HSK 2 unlock callout");

  // Subsequent answer in same run should NOT re-fire high score or high floor
  state.score = 1700;
  state.streak = 11;
  state.fastStreak = 4;
  const nextEvs = detectRunCallouts({
    state,
    prevBestScore: 1200,
    prevBestFloor: 4,
    justFlooredUp: false,
  });
  assert.equal(nextEvs.length, 0);
});

import { TUTORIAL_KEY, TUTORIAL_STEPS, shouldShowTutorial } from "../src/tutorial.js";

test("first-time user tutorial shows once until onboarded", () => {
  assert.equal(TUTORIAL_STEPS.length, 4);
  const mem = {};
  const fakeStore = {
    get: (k, d) => (k in mem ? mem[k] : d),
    set: (k, v) => {
      mem[k] = v;
    },
  };
  assert.equal(shouldShowTutorial(fakeStore), true);
  fakeStore.set(TUTORIAL_KEY, true);
  assert.equal(shouldShowTutorial(fakeStore), false);
});

import { getStreakState, recordDailyPlay } from "../src/streak.js";
import { parseTime, formatTimeLabel, buildReminderCopy } from "../src/reminders.js";

test("daily play streak increments on consecutive days, is idempotent same day, and resets after a gap", () => {
  const day1 = new Date(2026, 11, 20, 10, 0, 0);
  const day1Late = new Date(2026, 11, 20, 22, 30, 0);
  const day2 = new Date(2026, 11, 21, 9, 0, 0);
  const day4 = new Date(2026, 11, 23, 12, 0, 0);

  let data = {};
  const r1 = recordDailyPlay(data, day1);
  assert.equal(r1.incremented, true);
  assert.equal(r1.state.current, 1);
  assert.equal(r1.state.best, 1);
  assert.equal(r1.state.playedToday, true);
  assert.equal(r1.state.days.length, 7);
  data = r1.data;

  // Same day again does not double-increment
  const r1b = recordDailyPlay(data, day1Late);
  assert.equal(r1b.incremented, false);
  assert.equal(r1b.state.current, 1);

  // Next day before playing: atRisk is true, streak still shown
  const beforeDay2 = getStreakState(data, day2);
  assert.equal(beforeDay2.atRisk, true);
  assert.equal(beforeDay2.playedToday, false);
  assert.equal(beforeDay2.current, 1);

  // Playing on day 2 increments to 2
  const r2 = recordDailyPlay(data, day2);
  assert.equal(r2.incremented, true);
  assert.equal(r2.state.current, 2);
  assert.equal(r2.state.best, 2);
  data = r2.data;

  // Skipping day 3 resets current streak to 0 on day 4 while preserving best
  const onDay4Before = getStreakState(data, day4);
  assert.equal(onDay4Before.current, 0);
  assert.equal(onDay4Before.best, 2);
  const r4 = recordDailyPlay(data, day4);
  assert.equal(r4.state.current, 1);
  assert.equal(r4.state.best, 2);
});

test("reminder time parsing, formatting, and streak-aware copy work cleanly", () => {
  assert.deepEqual(parseTime("19:30"), { hour: 19, minute: 30 });
  assert.deepEqual(parseTime("invalid"), { hour: 19, minute: 0 });
  assert.equal(formatTimeLabel("08:05"), "8:05 AM");
  assert.equal(formatTimeLabel("19:00"), "7:00 PM");
  assert.ok(buildReminderCopy(5).title.includes("5-day streak"));
  assert.ok(buildReminderCopy(0).title.includes("Tone Tower"));
});
