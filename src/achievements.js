export const ACHIEVEMENTS = [
  { id: "first_climb", icon: "🐣", title: "First Steps", desc: "Complete your first run" },
  { id: "streak_10", icon: "🔥", title: "Ten in a Row", desc: "Hit a 10-answer streak" },
  { id: "streak_25", icon: "⚡", title: "Unstoppable", desc: "Hit a 25-answer streak" },
  { id: "streak_50", icon: "👑", title: "Dragon Focus", desc: "Hit a 50-answer streak" },
  { id: "speed_5", icon: "🚀", title: "Lightning Reflexes", desc: "Land 5 fast answers in a row" },
  { id: "floor_5", icon: "🏯", title: "Tower Climber", desc: "Reach Floor 5" },
  { id: "floor_10", icon: "🌤️", title: "Skyward", desc: "Reach Floor 10" },
  { id: "floor_20", icon: "🐉", title: "Cloud Piercer", desc: "Reach Floor 20" },
  { id: "score_2500", icon: "💰", title: "High Roller", desc: "Score 2,500+ in Challenge mode" },
  { id: "score_7500", icon: "🏆", title: "Tower Legend", desc: "Score 7,500+ in Challenge mode" },
  { id: "master_1", icon: "🌟", title: "First Mastery", desc: "Master your first Mandarin word" },
  { id: "master_25", icon: "🎓", title: "Jade Scholar", desc: "Master 25 Mandarin words" },
];

const BY_ID = new Map(ACHIEVEMENTS.map((a) => [a.id, a]));

export function getAchievement(id) {
  return BY_ID.get(id) || null;
}

/**
 * Evaluates in-run and end-of-run milestones.
 * Mutates `unlocked` object (mapping id -> timestamp) and returns newly unlocked achievement objects.
 */
export function evaluateAchievements(unlocked, ctx, now = Date.now()) {
  const newly = [];
  const grant = (id) => {
    if (!unlocked[id] && BY_ID.has(id)) {
      unlocked[id] = now;
      newly.push(BY_ID.get(id));
    }
  };

  const {
    streak = 0,
    fastStreak = 0,
    floor = 1,
    score = 0,
    mode = "challenge",
    masteredCount = 0,
    runEnded = false,
  } = ctx;

  if (runEnded) grant("first_climb");
  if (streak >= 10) grant("streak_10");
  if (streak >= 25) grant("streak_25");
  if (streak >= 50) grant("streak_50");
  if (fastStreak >= 5) grant("speed_5");
  if (floor >= 5) grant("floor_5");
  if (floor >= 10) grant("floor_10");
  if (floor >= 20) grant("floor_20");
  if (mode === "challenge" && score >= 2500) grant("score_2500");
  if (mode === "challenge" && score >= 7500) grant("score_7500");
  if (masteredCount >= 1) grant("master_1");
  if (masteredCount >= 25) grant("master_25");

  return newly;
}

/**
 * Computes mid-run callout events (streaks, live high score, new floor record, speed combo, floor milestones)
 * without repeating the same mid-run record banner twice in one run.
 */
export function detectRunCallouts({
  state,
  prevBestScore = 0,
  prevBestFloor = 0,
  justFlooredUp = false,
  justMasteredWord = null,
}) {
  const events = [];

  // 1. Live New High Score (Challenge mode, only when beating a real prior score > 0, once per run)
  if (
    state.mode === "challenge" &&
    prevBestScore > 0 &&
    !state.notifiedHighScore &&
    state.score > prevBestScore
  ) {
    state.notifiedHighScore = true;
    events.push({
      kind: "record",
      icon: "🏆",
      title: "NEW HIGH SCORE!",
      sub: `Passed ${prevBestScore.toLocaleString()} pts!`,
      confetti: "gold",
      sfx: "record",
    });
  }

  // 2. Live New Highest Floor (Challenge mode, only when beating a prior floor >= 2, once per run)
  if (
    state.mode === "challenge" &&
    prevBestFloor >= 2 &&
    !state.notifiedHighFloor &&
    state.floor > prevBestFloor
  ) {
    state.notifiedHighFloor = true;
    events.push({
      kind: "record",
      icon: "🏯",
      title: `NEW RECORD · FLOOR ${state.floor}!`,
      sub: `Higher than ever before!`,
      confetti: "gold",
      sfx: "record",
    });
  }

  // 3. Word Mastered in Learning mode
  if (justMasteredWord) {
    events.push({
      kind: "master",
      icon: "🌟",
      title: "WORD MASTERED!",
      sub: `${justMasteredWord[0]} · ${justMasteredWord[1]} (${justMasteredWord[2]})`,
      confetti: "emerald",
      sfx: "master",
    });
  }

  // 4. Combo Streak milestones (5, 10, 20, 30, 40, 50...)
  const s = state.streak;
  if (s === 5) {
    events.push({
      kind: "streak",
      icon: "🔥",
      title: "5 IN A ROW!",
      sub: "Heating up · ×1.5 score",
      confetti: "mini",
      sfx: "streak",
    });
  } else if (s >= 10 && s % 10 === 0) {
    const label =
      s === 10
        ? "ON FIRE · ×2.0 score"
        : s === 20
          ? "MAX MULTIPLIER · ×3.0!"
          : "UNSTOPPABLE!";
    events.push({
      kind: "streak",
      icon: s >= 30 ? "👑" : s >= 20 ? "⚡" : "🔥🔥",
      title: `${s} IN A ROW!`,
      sub: label,
      confetti: s >= 20 ? "fireworks" : "fire",
      sfx: "streak",
    });
  }

  // 5. Speed streak (every 5 lightning-fast answers in a row)
  if (state.fastStreak >= 3 && (state.fastStreak === 3 || state.fastStreak % 5 === 0)) {
    events.push({
      kind: "speed",
      icon: "⚡",
      title: `${state.fastStreak}× SPEED COMBO!`,
      sub: "Lightning-fast bonus time!",
      confetti: state.fastStreak >= 5 ? "cyan" : "none",
      sfx: "none",
    });
  }

  // 6. Tower Floor milestones (every 5 floors, plus HSK tier unlocks at 5 & 12)
  if (justFlooredUp && state.floor === 5) {
    events.push({
      kind: "floor",
      icon: "🏯",
      title: "FLOOR 5 · HSK 2 UNLOCKED!",
      sub: "Power-ups +1",
      confetti: "mini",
      sfx: "none",
    });
  } else if (justFlooredUp && state.floor === 12) {
    events.push({
      kind: "floor",
      icon: "🐉",
      title: "FLOOR 12 · HSK 3 UNLOCKED!",
      sub: "Welcome to the upper tower",
      confetti: "fire",
      sfx: "none",
    });
  } else if (justFlooredUp && state.floor % 5 === 0) {
    events.push({
      kind: "floor",
      icon: "🏯",
      title: `FLOOR ${state.floor} REACHED!`,
      sub: "Power-ups recharged +1",
      confetti: "mini",
      sfx: "none",
    });
  }

  return events;
}
