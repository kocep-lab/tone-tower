import { wordStatus, pickLearnWord } from "./srs.js";

export const stripTone = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
export const maxTier = (floor) => (floor >= 12 ? 3 : floor >= 5 ? 2 : 1);
export const timeLimit = (floor) => Math.max(3.5, 10 - floor * 0.25);
export const multiplier = (streak) => 1 + Math.min(streak, 20) * 0.1;

/**
 * Question types:
 * 0: Hanzi -> Meaning
 * 1: Hanzi -> Pinyin
 * 2: Meaning -> Hanzi
 * 3: Pinyin -> Meaning
 * 4: Listening (Audio only) -> Meaning (only when audioEnabled is true)
 */
export function pickQuestion({ words, state, stats, qcount, missed, audioEnabled, rand = Math.random }) {
  let pool;
  let w;
  let types;

  if (state.mode === "learn") {
    pool = words;
    w = pickLearnWord(words, stats, qcount, state.lastWord, rand);
    const sk = (stats[w[0]] && stats[w[0]].streak) || 0;
    types = sk < 1 ? [0, 2] : sk < 3 ? [0, 1, 2, 4] : [0, 1, 2, 3, 4];
  } else {
    const tier = maxTier(state.floor);
    pool = words.filter((x) => x[3] <= tier);
    const missedPool = pool.filter((x) => missed[x[0]] && x !== state.lastWord);
    const hi = pool.filter((x) => x[3] === tier && x !== state.lastWord);
    const strug = pool.filter((x) => wordStatus(stats, x[0]) === "struggling" && x !== state.lastWord);

    if (strug.length && rand() < 0.3) {
      w = strug[Math.floor(rand() * strug.length)];
    } else if (missedPool.length && rand() < 0.25) {
      w = missedPool[Math.floor(rand() * missedPool.length)];
    } else {
      const src = rand() < 0.6 && hi.length ? hi : pool.filter((x) => x !== state.lastWord);
      w = src[Math.floor(rand() * src.length)] || pool[0];
    }
    types = state.floor < 3 ? [0, 0, 2] : state.floor < 8 ? [0, 1, 2, 4] : [0, 1, 2, 3, 1, 4];
  }

  if (!audioEnabled) {
    types = types.filter((t) => t !== 4);
  }

  state.lastWord = w;
  const t = types[Math.floor(rand() * types.length)];
  const field = { 0: 2, 1: 1, 2: 0, 3: 2, 4: 2 }[t];
  const answer = w[field];

  // Exclude ambiguous distractors: never pick a word with the same hanzi, pinyin, or English meaning
  let candidates = pool.filter(
    (x) => x !== w && x[0] !== w[0] && x[1] !== w[1] && x[2] !== w[2] && x[field] !== answer
  );
  if (t === 1) {
    const sim = candidates.filter((x) => stripTone(x[1])[0] === stripTone(w[1])[0]);
    if (sim.length >= 3) candidates = sim;
  }

  // Shuffle and pick 3 distractors with distinct displayed values
  candidates.sort(() => rand() - 0.5);
  const distractors = [];
  const usedDisplay = new Set([answer]);
  for (const c of candidates) {
    if (distractors.length >= 3) break;
    if (usedDisplay.has(c[field])) continue;
    usedDisplay.add(c[field]);
    distractors.push(c);
  }

  const optW = [w, ...distractors].sort(() => rand() - 0.5);
  return { w, t, answer, optW, field };
}

export function clampLives(lives) {
  return Math.max(0, Math.min(3, lives));
}
