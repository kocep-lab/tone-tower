export const store = {
  get(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null || raw === undefined) return fallback;
      const parsed = JSON.parse(raw);
      return parsed === null || parsed === undefined ? fallback : parsed;
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage quota or private-mode errors
    }
  },
};

export function getDeckData() {
  return store.get("tt_deck", {});
}

export function getDeckKeys() {
  return Object.keys(getDeckData());
}

export function addToDeck(hanzi) {
  const d = getDeckData();
  if (!d[hanzi]) {
    d[hanzi] = { box: 0, due: 0 };
    store.set("tt_deck", d);
  }
}

export function removeFromDeck(hanzi) {
  const d = getDeckData();
  delete d[hanzi];
  store.set("tt_deck", d);
}
