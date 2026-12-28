export const STREAK_KEY = "tt_daily_streak";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Local calendar date key YYYY-MM-DD (avoids UTC midnight drift). */
export function localDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Shift a YYYY-MM-DD key by deltaDays using local noon (DST-safe). */
export function shiftDateKey(key, deltaDays) {
  const [y, m, d] = key.split("-").map(Number);
  const dt = new Date(y, m - 1, d + deltaDays, 12, 0, 0);
  return localDateKey(dt);
}

/** Return the current streak display state and a 7-day activity strip. */
export function getStreakState(raw, now = new Date()) {
  const data = raw && typeof raw === "object" ? raw : {};
  const today = localDateKey(now);
  const yesterday = shiftDateKey(today, -1);
  const lastDate = typeof data.lastDate === "string" ? data.lastDate : null;
  const best = Number(data.best) || 0;
  const history = Array.isArray(data.history) ? data.history : lastDate ? [lastDate] : [];
  const historySet = new Set(history);

  const playedToday = lastDate === today;
  const atRisk = !playedToday && lastDate === yesterday && (Number(data.current) || 0) > 0;
  const current = playedToday || atRisk ? Number(data.current) || 0 : 0;

  const days = [];
  for (let offset = -6; offset <= 0; offset++) {
    const key = shiftDateKey(today, offset);
    const [y, m, d] = key.split("-").map(Number);
    const wd = WEEKDAYS[new Date(y, m - 1, d, 12, 0, 0).getDay()];
    days.push({
      key,
      label: wd.slice(0, 1),
      fullLabel: wd,
      played: historySet.has(key),
      isToday: offset === 0,
    });
  }

  return { current, best, lastDate, playedToday, atRisk, days };
}

/** Record play activity for today. Idempotent within the same local calendar day. */
export function recordDailyPlay(raw, now = new Date()) {
  const prev = raw && typeof raw === "object" ? raw : {};
  const today = localDateKey(now);
  const yesterday = shiftDateKey(today, -1);

  if (prev.lastDate === today && (Number(prev.current) || 0) > 0) {
    return {
      data: prev,
      incremented: false,
      state: getStreakState(prev, now),
    };
  }

  const prevCurrent = Number(prev.current) || 0;
  const nextCurrent = prev.lastDate === yesterday ? prevCurrent + 1 : 1;
  const nextBest = Math.max(Number(prev.best) || 0, nextCurrent);
  const prevHist = Array.isArray(prev.history) ? prev.history : prev.lastDate ? [prev.lastDate] : [];
  const histSet = new Set(prevHist);
  histSet.add(today);
  const history = [...histSet].sort().slice(-14);

  const data = {
    current: nextCurrent,
    best: nextBest,
    lastDate: today,
    history,
  };

  return {
    data,
    incremented: true,
    state: getStreakState(data, now),
  };
}
