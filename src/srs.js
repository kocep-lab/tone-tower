export const MASTER_N = 12; // right answers in a row to count as mastered
export const INT = [2, 3, 4, 6, 8, 12, 16, 24, 36, 60, 100]; // questions until return, by streak
export const MASTERED_INT = 250; // mastered words return rarely to retest
export const LEVELS = [1, 2, 3];

export function recordWordResult(stats, qcount, hanzi, ok, isLearn) {
  const st = stats[hanzi] || (stats[hanzi] = { seen: 0, correct: 0, streak: 0, recent: [] });
  st.seen++;
  if (ok) {
    st.correct++;
    st.streak++;
  } else {
    st.streak = 0;
  }
  st.recent = (st.recent || []).concat(ok ? 1 : 0).slice(-6);
  let nextQ = qcount;
  if (isLearn) {
    nextQ = qcount + 1;
    st.due = nextQ + (st.streak >= MASTER_N ? MASTERED_INT : INT[Math.min(st.streak, INT.length - 1)]);
  }
  return nextQ;
}

export function wordStatus(stats, hanzi) {
  const st = stats[hanzi];
  if (!st || !st.seen) return "new";
  const acc = st.correct / st.seen;
  if (st.streak >= MASTER_N && acc >= 0.8) return "expert";
  const rc = st.recent || [];
  const rAcc = rc.length ? rc.reduce((a, b) => a + b, 0) / rc.length : acc;
  if (st.seen >= 2 && rAcc < 0.6) return "struggling";
  return "learning";
}

export function levelInfo(words, stats, level) {
  const ws = words.filter((w) => w[3] === level);
  const expert = ws.filter((w) => wordStatus(stats, w[0]) === "expert").length;
  const seen = ws.filter((w) => stats[w[0]] && stats[w[0]].seen).length;
  return {
    l: level,
    total: ws.length,
    expert,
    seen,
    pct: ws.length ? Math.round((expert / ws.length) * 100) : 0,
  };
}

export function pickLearnWord(words, stats, qcount, lastWord, rand = Math.random) {
  const due = words.filter(
    (w) => stats[w[0]] && stats[w[0]].seen && (stats[w[0]].due || 0) <= qcount && w !== lastWord
  );
  let fresh = words.filter((w) => !(stats[w[0]] && stats[w[0]].seen) && w !== lastWord);
  if (fresh.length) {
    const minT = Math.min(...fresh.map((w) => w[3]));
    fresh = fresh.filter((w) => w[3] === minT); // introduce new words easiest-first
  }
  if (fresh.length && (due.length < 4 || rand() < 0.15)) {
    return fresh[Math.floor(rand() * fresh.length)];
  }
  if (due.length) {
    due.sort((a, b) => stats[a[0]].streak - stats[b[0]].streak || rand() - 0.5);
    return due[Math.floor(rand() * Math.min(3, due.length))];
  }
  const seen = words
    .filter((w) => stats[w[0]] && stats[w[0]].seen && w !== lastWord)
    .sort((a, b) => (stats[a[0]].due || 0) - (stats[b[0]].due || 0));
  return seen[0] || words[Math.floor(rand() * words.length)];
}
