import "./style.css";
import { W } from "./words.js";
import { store, getDeckData, getDeckKeys, addToDeck, removeFromDeck } from "./storage.js";
import { MASTER_N, LEVELS, recordWordResult, wordStatus, levelInfo } from "./srs.js";
import { maxTier, timeLimit, multiplier, pickQuestion, clampLives } from "./game.js";
import { unlockAudio, playSfx, speakWord, stopSpeech } from "./audio.js";
import { ACHIEVEMENTS, evaluateAchievements, detectRunCallouts } from "./achievements.js";
import {
  burstConfetti,
  showCelebrationBanner,
  spawnScoreFloat,
  animateCountUp,
  haptic,
} from "./celebrate.js";
import { App } from "@capacitor/app";
import { createTutorialController, shouldShowTutorial } from "./tutorial.js";
import { STREAK_KEY, getStreakState, recordDailyPlay } from "./streak.js";
import { syncDailyReminder, sendTestReminder } from "./reminders.js";

const $ = (id) => document.getElementById(id);
const byHanzi = (h) => W.find((w) => w[0] === h);
const rivals = [
  ["龙 Dragon88", 9400],
  ["PandaPro", 7150],
  ["Mei_Mei", 5200],
  ["TonesMaster", 3600],
  ["xiaoming", 2100],
  ["newbie123", 900],
];

// ---------- Settings & Theme ----------
const settings = {
  audio: store.get("tt_audio", true),
  pinyin: store.get("tt_pinyin", true),
  voice: store.get("tt_voice", "male"),
  speed: store.get("tt_speed", 1),
  theme: store.get("tt_theme", "system"),
  reminderEnabled: store.get("tt_rem_on", false),
  reminderTime: store.get("tt_rem_time", "19:00"),
};

let dailyStreak = store.get(STREAK_KEY, {});

const darkMedia =
  typeof window !== "undefined" && window.matchMedia
    ? window.matchMedia("(prefers-color-scheme: dark)")
    : null;

function applyTheme() {
  const isDark =
    settings.theme === "dark" ||
    (settings.theme !== "light" && Boolean(darkMedia && darkMedia.matches));
  document.documentElement.dataset.theme = isDark ? "dark" : "light";
  const meta = $("themeColorMeta");
  if (meta) meta.setAttribute("content", isDark ? "#0d1528" : "#fdf8f0");
}

if (darkMedia && darkMedia.addEventListener) {
  darkMedia.addEventListener("change", () => {
    if (settings.theme === "system") applyTheme();
  });
}
applyTheme();

function openSettingsModal() {
  $("settingsModal").classList.remove("hidden");
}
function closeSettingsModal() {
  $("settingsModal").classList.add("hidden");
}

$("openSettings").onclick = openSettingsModal;
$("closeSettings").onclick = closeSettingsModal;
$("settingsModal").onclick = (e) => {
  if (e.target === $("settingsModal")) closeSettingsModal();
};
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (tutorial && tutorial.isOpen()) tutorial.close(true);
    else if (!$("settingsModal").classList.contains("hidden")) closeSettingsModal();
  }
});

const speak = (hanzi, forceEnabled) =>
  speakWord(hanzi, forceEnabled !== undefined ? forceEnabled : settings.audio, {
    voice: settings.voice,
    speed: settings.speed,
  });

function saveSettings() {
  store.set("tt_audio", settings.audio);
  store.set("tt_pinyin", settings.pinyin);
  store.set("tt_voice", settings.voice);
  store.set("tt_speed", settings.speed);
  store.set("tt_theme", settings.theme);
  store.set("tt_rem_on", settings.reminderEnabled);
  store.set("tt_rem_time", settings.reminderTime);
  applyTheme();
  syncSettingsUI();
}

function syncSettingsUI() {
  $("audioToggle").checked = settings.audio;
  $("pinyinToggle").checked = settings.pinyin;
  $("voiceSelect").value = settings.voice;
  $("speedSelect").value = String(settings.speed);
  $("themeSelect").value = settings.theme;
  $("reminderToggle").checked = settings.reminderEnabled;
  $("reminderTime").value = settings.reminderTime;
  $("reminderTimeRow").style.opacity = settings.reminderEnabled ? 1 : 0.5;
  $("reminderTime").disabled = !settings.reminderEnabled;
  for (const id of ["gAudio", "fcAudio"]) {
    $(id).textContent = settings.audio ? "🔊" : "🔇";
    $(id).style.opacity = settings.audio ? 1 : 0.5;
  }
  for (const id of ["gPinyin", "fcPinyin"]) {
    $(id).style.opacity = settings.pinyin ? 1 : 0.45;
    $(id).style.background = settings.pinyin ? "var(--primary)" : "var(--card-subtle)";
    $(id).style.color = settings.pinyin ? "var(--primary-foreground)" : "inherit";
  }
}

async function applyReminder(requestPermission = false) {
  const st = getStreakState(dailyStreak);
  const res = await syncDailyReminder({
    enabled: settings.reminderEnabled,
    time: settings.reminderTime,
    streakDays: st.current,
    requestPermission,
  });
  if (res.denied && settings.reminderEnabled) {
    settings.reminderEnabled = false;
    saveSettings();
  }
  $("reminderStatus").textContent = res.status;
}

$("themeSelect").onchange = (e) => {
  settings.theme = e.target.value;
  saveSettings();
};
$("audioToggle").onchange = (e) => {
  settings.audio = e.target.checked;
  saveSettings();
  if (settings.audio) playSfx("good", true);
  else stopSpeech();
};
$("pinyinToggle").onchange = (e) => {
  settings.pinyin = e.target.checked;
  saveSettings();
};
$("voiceSelect").onchange = (e) => {
  settings.voice = e.target.value;
  saveSettings();
  if (settings.audio) speak("你好", true);
};
$("speedSelect").onchange = (e) => {
  settings.speed = Number(e.target.value) || 1;
  saveSettings();
  if (settings.audio) speak("你好", true);
};
$("reminderToggle").onchange = async (e) => {
  settings.reminderEnabled = e.target.checked;
  saveSettings();
  await applyReminder(true);
};
$("reminderTime").onchange = async (e) => {
  settings.reminderTime = e.target.value || "19:00";
  saveSettings();
  if (settings.reminderEnabled) await applyReminder(false);
};
$("testReminder").onclick = async () => {
  const st = getStreakState(dailyStreak);
  const res = await sendTestReminder(st.current);
  $("reminderStatus").textContent = res.status;
};

function toggleAudio() {
  settings.audio = !settings.audio;
  saveSettings();
  if (settings.audio) playSfx("good", true);
  else stopSpeech();
}

function togglePinyin() {
  settings.pinyin = !settings.pinyin;
  saveSettings();
  if (cur && !$("game").classList.contains("hidden")) renderQuestionFace();
  if (!$("cards").classList.contains("hidden")) fcRender(true);
}

$("gAudio").onclick = $("fcAudio").onclick = toggleAudio;
$("gPinyin").onclick = $("fcPinyin").onclick = togglePinyin;
$("voiceStatus").textContent = "Neural Mandarin voices built in.";
$("buildVersion").textContent = typeof __BUILD_ID__ !== "undefined" ? __BUILD_ID__ : "dev";

$("testAudio").onclick = () => {
  unlockAudio();
  if (!settings.audio) {
    $("voiceStatus").textContent = "Audio is off. Turn it on first.";
    return;
  }
  playSfx("up", true);
  setTimeout(() => speak("你好", true), 350);
  setTimeout(() => {
    $("voiceStatus").textContent = "Neural Mandarin voices built in.";
  }, 2200);
};

// ---------- Navigation + Back button ----------
const SCREENS = ["start", "game", "over", "cards", "stats", "learn", "lover"];
let activeScreen = "start";
let runId = 0;
let pendingTimer = null;

function clearPending() {
  if (pendingTimer !== null) {
    clearTimeout(pendingTimer);
    pendingTimer = null;
  }
}

function show(id, pushHistory = true) {
  activeScreen = id;
  SCREENS.forEach((x) => $(x).classList.toggle("hidden", x !== id));
  if (pushHistory && id !== "start" && typeof history !== "undefined" && history.pushState) {
    try {
      history.pushState({ screen: id }, "");
    } catch {}
  }
}

function lbRender(el) {
  const mine = store.get("tt_scores", []);
  const rows = rivals
    .map((r) => ({ n: r[0], s: r[1] }))
    .concat(mine.slice(0, 5).map((s) => ({ n: "You", s, me: true })))
    .sort((a, b) => b.s - a.s)
    .slice(0, 8);
  el.innerHTML = rows
    .map(
      (r, i) =>
        `<li class="flex justify-between ${r.me ? "font-bold text-[var(--primary)]" : ""}"><span>${i + 1}. ${r.n}</span><span>${r.s}</span></li>`
    )
    .join("");
}

function renderHomeStreak() {
  const st = getStreakState(dailyStreak);
  const pill = $("homeStreakPill");
  const txt = $("homeStreakText");
  if (!pill || !txt) return;
  if (st.current > 0 && st.playedToday) {
    txt.textContent = `${st.current}-day streak ✓`;
    pill.style.borderColor = "var(--success)";
  } else if (st.atRisk) {
    txt.textContent = `${st.current}-day streak · play today`;
    pill.style.borderColor = "var(--warning)";
  } else {
    txt.textContent = "0-day streak";
    pill.style.borderColor = "";
  }
}

$("homeStreakPill").onclick = () => {
  renderStats();
  show("stats");
};

function home(pushHistory = false) {
  clearPending();
  runId++;
  if (S) S.alive = false;
  stopSpeech();
  $("card").classList.remove("card-on-fire", "card-godlike");
  $("bestStart").textContent = store.get("tt_floor", 0);
  $("bestScoreStart").textContent = store.get("tt_best", 0);
  $("deckCount").textContent = getDeckKeys().length;
  $("achCount").textContent = `${Object.keys(achievements).length}/${ACHIEVEMENTS.length}`;
  renderHomeStreak();
  lbRender($("lbStart"));
  show("start", pushHistory);
}

$("homeBtn1").onclick =
  $("homeBtn2").onclick =
  $("homeBtn3").onclick =
  $("homeBtn4").onclick =
  $("homeBtn5").onclick =
  $("exitGame").onclick =
    () => home(false);

// Handle Android hardware Back button (Capacitor) + browser back button
try {
  App.addListener("backButton", () => {
    if (tutorial && tutorial.isOpen()) {
      tutorial.close(true);
    } else if (!$("settingsModal").classList.contains("hidden")) {
      closeSettingsModal();
    } else if (activeScreen !== "start") {
      home(false);
    } else {
      App.exitApp();
    }
  });
} catch {
  // Not running inside Capacitor native shell
}

window.addEventListener("popstate", () => {
  if (activeScreen !== "start") home(false);
});

// ---------- Word stats & Achievements ----------
let stats = store.get("tt_stats", {});
let qcount = store.get("tt_q", 0);
let achievements = store.get("tt_ach", {});
const masteredTotal = () => W.filter((w) => wordStatus(stats, w[0]) === "expert").length;

function checkAndFireAchievements(runEnded = false) {
  const newly = evaluateAchievements(achievements, {
    streak: S ? S.streak : 0,
    fastStreak: S ? S.fastStreak : 0,
    floor: S ? S.floor : 1,
    score: S ? S.score : 0,
    mode: S ? S.mode : "challenge",
    masteredCount: masteredTotal(),
    runEnded,
  });
  if (!newly.length) return false;
  store.set("tt_ach", achievements);
  $("achCount").textContent = `${Object.keys(achievements).length}/${ACHIEVEMENTS.length}`;
  newly.forEach((a) => {
    showCelebrationBanner({
      kind: "achieve",
      eyebrow: "🏅 Achievement Unlocked",
      icon: a.icon,
      title: a.title,
      sub: a.desc,
      duration: 2200,
    });
  });
  burstConfetti("fireworks");
  haptic("heavy");
  return true;
}

function markPlayedToday() {
  const res = recordDailyPlay(dailyStreak);
  if (!res.incremented) return;
  dailyStreak = res.data;
  store.set(STREAK_KEY, dailyStreak);
  renderHomeStreak();
  const n = res.state.current;
  showCelebrationBanner({
    kind: "streak",
    eyebrow: "Daily Play Streak",
    icon: "🔥",
    title: n === 1 ? "Day 1 Streak Started!" : `Day ${n} Streak!`,
    sub: n === 1 ? "Come back tomorrow to keep it growing" : `Best daily streak: ${res.state.best} days`,
    duration: 2100,
  });
  burstConfetti("mini");
  if (settings.reminderEnabled) {
    applyReminder(false);
  }
}

function recordResult(hanzi, ok, isLearn) {
  qcount = recordWordResult(stats, qcount, hanzi, ok, isLearn);
  if (isLearn) store.set("tt_q", qcount);
  store.set("tt_stats", stats);
  markPlayedToday();
}

function lvlBars() {
  return LEVELS.map((l) => {
    const i = levelInfo(W, stats, l);
    return `<div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-3">
      <div class="flex justify-between text-sm"><b>HSK ${l}</b><span>${i.pct}% mastered <span class="text-xs text-[var(--muted-foreground)]">(${i.expert}/${i.total} words)</span></span></div>
      <div class="h-2 rounded-full bg-[var(--background)] border border-[var(--border)] overflow-hidden my-2"><div style="width:${i.pct}%;background:var(--success);height:100%"></div></div>
      <div class="text-xs text-[var(--muted-foreground)]">${i.seen}/${i.total} words seen</div>
    </div>`;
  }).join("");
}

function learnHome() {
  const tot = W.length;
  const ex = W.filter((w) => wordStatus(stats, w[0]) === "expert").length;
  $("learnHeadline").innerHTML = `${ex}/${tot} words mastered<div class="text-sm font-normal text-[var(--muted-foreground)]">Your progress by HSK level</div>`;
  $("lvlList").innerHTML = lvlBars();
  show("learn");
}

$("learnBtn").onclick = learnHome;
$("startLearn").onclick = () => startLearn();

// ---------- Game ----------
let S = null;
let lastTs = 0;
let locked = false;
let cur = null;
let missed = {};

function renderMasteryPill(hanzi) {
  const pill = $("wordMastery");
  if (!S || S.mode !== "learn") {
    pill.classList.add("hidden");
    return;
  }
  const st = stats[hanzi];
  const streak = st ? st.streak : 0;
  const isExpert = wordStatus(stats, hanzi) === "expert";
  pill.classList.remove("hidden");
  if (isExpert) {
    pill.textContent = "🌟 Mastered";
    pill.style.color = "var(--success)";
  } else {
    pill.textContent = `${streak} / ${MASTER_N}`;
    pill.style.color = streak >= 6 ? "var(--warning)" : "var(--muted-foreground)";
  }
}

// Pinyin shown above hanzi only where it doesn't give away the answer
function renderQuestionFace() {
  const { w, t } = cur;
  const qEl = $("question");
  if (t === 4) {
    $("qPy").textContent = "";
    qEl.innerHTML = `<button id="listenBig" class="px-6 py-3 rounded-2xl bg-[var(--background)] border border-[var(--border)] text-5xl active:scale-95 transition">🔊</button>`;
    qEl.className = "min-h-[4.5rem] flex items-center justify-center";
    $("listenBig").onclick = () => speak(w[0], true);
  } else {
    const q = { 0: w[0], 1: w[0], 2: w[2], 3: w[1] }[t];
    $("qPy").textContent = settings.pinyin && t === 0 ? w[1] : "";
    qEl.textContent = q;
    qEl.className =
      "font-bold leading-tight min-h-[4.5rem] flex items-center justify-center " +
      (t === 2 ? "text-3xl" : t === 3 ? "text-4xl" : "text-6xl");
  }
  [...$("opts").children].forEach((b, i) => {
    const ow = cur.optW[i];
    if (cur.t === 2) {
      b.innerHTML =
        (settings.pinyin ? `<div class="py">${ow[1]}</div>` : "") + `<div class="text-3xl">${ow[0]}</div>`;
    }
  });
}

function render() {
  cur = pickQuestion({
    words: W,
    state: S,
    stats,
    qcount,
    missed,
    audioEnabled: settings.audio,
  });
  locked = false;
  const { w, t, optW, field } = cur;
  $("prompt").textContent = {
    0: "What does this mean?",
    1: "Pick the pinyin",
    2: "Pick the character",
    3: "What does this pinyin mean?",
    4: "What did you hear?",
  }[t];
  renderMasteryPill(w[0]);
  $("opts").innerHTML = optW
    .map(
      (o, i) =>
        `<button data-i="${i}" class="opt py-4 px-2 rounded-xl border border-[var(--border)] bg-[var(--card)] text-base sm:text-lg font-medium leading-snug">${t === 2 ? "" : o[field]}</button>`
    )
    .join("");
  [...$("opts").children].forEach((b, i) => (b.onclick = () => answer(b, optW[i])));
  renderQuestionFace();
  $("speak").style.visibility = t === 2 || t === 4 ? "hidden" : "visible";
  S.limit = timeLimit(S.floor);
  if (t !== 2) speak(w[0], settings.audio);
  $("tier").textContent = S.mode === "learn" ? "All words" : "HSK tier " + maxTier(S.floor);
  S.qStart = S.time;
}

$("speak").onclick = () => {
  if (!settings.audio) {
    settings.audio = true;
    saveSettings();
  }
  if (cur) speak(cur.w[0], true);
};

function hud() {
  $("floor").textContent = S.floor;
  $("score").textContent = S.score;
  const lv = clampLives(S.lives);
  $("lives").textContent = "❤️".repeat(lv) + "🖤".repeat(3 - lv);
  const fireIcon = S.streak >= 20 ? "👑" : S.streak >= 10 ? "🔥🔥" : "🔥";
  $("streakTxt").textContent =
    S.streak >= 2 ? `${fireIcon} ${S.streak} streak ×${multiplier(S.streak).toFixed(1)}` : "";
  $("card").classList.toggle("card-on-fire", S.streak >= 10 && S.streak < 20);
  $("card").classList.toggle("card-godlike", S.streak >= 20);
  $("c5050").textContent = S.p5050;
  $("cFreeze").textContent = S.pFreeze;
  $("timeTxt").textContent = Math.max(0, S.time).toFixed(1) + "s";
  const pct = Math.max(0, Math.min(100, (S.time / S.cap) * 100));
  $("bar").style.width = pct + "%";
  $("bar").style.background = pct < 30 ? "var(--error)" : pct < 60 ? "var(--warning)" : "var(--success)";
}

function scheduleNext(fn, ms) {
  const myRun = runId;
  clearPending();
  pendingTimer = setTimeout(() => {
    pendingTimer = null;
    if (myRun === runId && S) fn();
  }, ms);
}

function answer(btn, ow) {
  if (locked || !S || !S.alive) return;
  locked = true;
  stopSpeech();
  const ok = ow[cur.field] === cur.answer;
  [...$("opts").children].forEach((b, i) => {
    if (cur.optW[i][cur.field] === cur.answer) {
      b.classList.add("border-[var(--success)]", "bg-[var(--success)]/20");
    }
  });
  const isLearn = S.mode === "learn";
  const before = wordStatus(stats, cur.w[0]);
  recordResult(cur.w[0], ok, isLearn);
  let justMasteredWord = null;
  if (ok && before !== "expert" && wordStatus(stats, cur.w[0]) === "expert") {
    justMasteredWord = cur.w;
    if (isLearn) S.newMastered[cur.w[0]] = cur.w;
  }
  if (isLearn) {
    if (ok) S.right++;
    renderMasteryPill(cur.w[0]);
  }
  if (ok) {
    const spent = S.qStart - S.time;
    const fast = spent < S.limit * 0.4;
    S.streak++;
    S.fastStreak = fast ? S.fastStreak + 1 : 0;
    const pts = Math.round((100 + (fast ? 50 : 0) + S.floor * 5) * multiplier(S.streak));
    S.score += pts;
    S.time = Math.min(S.cap, S.time + (fast ? 2.5 : 1.5));
    S.answered++;
    const justFlooredUp = S.answered % 5 === 0;
    if (justFlooredUp) {
      S.floor++;
      S.time = Math.min(S.cap, S.time + 1);
      $("feedback").textContent = `⬆️ Floor ${S.floor}!`;
    } else {
      $("feedback").textContent = `+${pts}${fast ? " ⚡ fast!" : ""}`;
    }
    if (justFlooredUp && S.floor % 5 === 0) {
      S.p5050++;
      S.pFreeze++;
      $("feedback").textContent += " · power-ups +1";
    }

    spawnScoreFloat(btn, `+${pts}${fast ? " ⚡" : ""}`, fast);

    const callouts = detectRunCallouts({
      state: S,
      prevBestScore: S.prevBestScore,
      prevBestFloor: S.prevBestFloor,
      justFlooredUp,
      justMasteredWord,
    });
    const unlockedAny = checkAndFireAchievements(false);

    let chosenSfx = justFlooredUp ? "up" : "good";
    callouts.forEach((ev) => {
      showCelebrationBanner(ev);
      if (ev.confetti && ev.confetti !== "none") burstConfetti(ev.confetti);
      if (ev.sfx && ev.sfx !== "none") chosenSfx = ev.sfx;
    });
    if (unlockedAny) chosenSfx = "achieve";
    else if (callouts.length) haptic("medium");

    playSfx(chosenSfx, settings.audio);

    $("card").classList.remove("pop");
    void $("card").offsetWidth;
    $("card").classList.add("pop");
    hud();
    scheduleNext(() => {
      if (S && S.alive) render();
    }, 450);
  } else {
    btn.classList.add("border-[var(--error)]", "bg-[var(--error)]/20");
    fail(`✗ ${cur.w[0]} · ${cur.w[1]} · ${cur.w[2]}`, false);
  }
}

function fail(msg, timedOut) {
  stopSpeech();
  if (timedOut) recordResult(cur.w[0], false, S.mode === "learn");
  S.streak = 0;
  S.fastStreak = 0;
  S.lives = timedOut ? 0 : Math.max(0, S.lives - 1);
  missed[cur.w[0]] = cur.w;
  S.missedList[cur.w[0]] = cur.w;
  $("feedback").textContent = msg;
  playSfx("bad", settings.audio);
  $("card").classList.remove("shake");
  void $("card").offsetWidth;
  $("card").classList.add("shake");
  hud();
  if (S.lives <= 0 || timedOut) {
    S.alive = false;
    scheduleNext(end, 1100);
    return;
  }
  scheduleNext(() => {
    if (S && S.alive) render();
  }, 1300);
}

function tick(ts) {
  if (!S || !S.alive) return;
  const dt = Math.min(0.1, (ts - lastTs) / 1000);
  lastTs = ts;
  if (!locked) {
    if (S.freeze > 0) S.freeze -= dt;
    else S.time -= dt;
    if (S.time <= 0) {
      S.time = 0;
      locked = true;
      fail("⏰ Time's up! " + cur.w[0] + " · " + cur.w[1] + " · " + cur.w[2], true);
    } else {
      hud();
    }
  }
  requestAnimationFrame(tick);
}

$("pu5050").onclick = () => {
  if (!S || locked || S.p5050 <= 0) return;
  S.p5050--;
  [...$("opts").children]
    .filter((b, i) => cur.optW[i][cur.field] !== cur.answer)
    .sort(() => Math.random() - 0.5)
    .slice(0, 2)
    .forEach((b) => (b.style.visibility = "hidden"));
  hud();
};

$("puFreeze").onclick = () => {
  if (!S || locked || S.pFreeze <= 0) return;
  S.pFreeze--;
  S.freeze = 5;
  $("feedback").textContent = "❄️ Time frozen for 5s";
  hud();
};

function startRun(mode) {
  clearPending();
  runId++;
  unlockAudio();
  $("card").classList.remove("card-on-fire", "card-godlike");
  missed = store.get("tt_missed", {});
  S = {
    mode,
    floor: 1,
    score: 0,
    lives: 3,
    streak: 0,
    fastStreak: 0,
    answered: 0,
    right: 0,
    time: 10,
    cap: 12,
    freeze: 0,
    p5050: 2,
    pFreeze: 2,
    alive: true,
    lastWord: null,
    missedList: {},
    newMastered: {},
    prevBestScore: store.get("tt_best", 0),
    prevBestFloor: store.get("tt_floor", 0),
    notifiedHighScore: false,
    notifiedHighFloor: false,
  };
  $("feedback").textContent = "";
  show("game");
  render();
  hud();
  lastTs = performance.now();
  requestAnimationFrame(tick);
}

const startGame = () => startRun("challenge");
const startLearn = () => startRun("learn");

function renderMissedList(containerId, addAllId) {
  const m = Object.values(S.missedList);
  const inDeck = new Set(getDeckKeys());
  $(addAllId).style.display = m.length ? "" : "none";
  $(addAllId).textContent = "➕ Add all to flashcards";
  $(containerId).innerHTML = m.length
    ? m
        .map(
          (w) => `<div class="flex items-center justify-between gap-2">
        <div class="min-w-0"><span class="text-xl">${w[0]}</span> <span class="text-[var(--muted-foreground)]">${w[1]}</span> · ${w[2]}</div>
        <div class="flex gap-1.5 shrink-0">
          <button data-say="${w[0]}" class="min-w-[36px] min-h-[36px] px-2 rounded border border-[var(--border)] text-xs">🔊</button>
          <button data-add="${w[0]}" class="min-h-[36px] px-2.5 rounded border border-[var(--border)] text-xs">${inDeck.has(w[0]) ? "✓ In deck" : "➕ Flashcard"}</button>
        </div></div>`
        )
        .join("")
    : "None, perfect!";
  $(containerId)
    .querySelectorAll("[data-say]")
    .forEach(
      (b) =>
        (b.onclick = () => {
          if (!settings.audio) {
            settings.audio = true;
            saveSettings();
          }
          speak(b.dataset.say, true);
        })
    );
  $(containerId)
    .querySelectorAll("[data-add]")
    .forEach(
      (b) =>
        (b.onclick = () => {
          addToDeck(b.dataset.add);
          renderMissedList(containerId, addAllId);
        })
    );
}

function learnEnd() {
  $("card").classList.remove("card-on-fire", "card-godlike");
  const unlockedAny = checkAndFireAchievements(true);
  $("lScore").textContent = `Floor ${S.floor} · ${S.right} correct`;
  const nm = Object.values(S.newMastered);
  $("lMaster").textContent = nm.length ? `🌟 Newly mastered: ${nm.map((w) => w[0]).join(" ")}` : "";
  renderMissedList("lMissed", "lAddAll");
  $("lLevels").innerHTML = lvlBars();
  show("lover");
  if (nm.length) {
    burstConfetti("emerald");
    if (!unlockedAny) playSfx("master", settings.audio);
  } else if (unlockedAny) {
    playSfx("achieve", settings.audio);
  }
}

function end() {
  $("card").classList.remove("card-on-fire", "card-godlike");
  if (S.mode === "learn") {
    learnEnd();
    return;
  }
  const prevBest = store.get("tt_best", 0);
  const prevFloor = store.get("tt_floor", 0);
  const isNewBest = S.score > 0 && S.score > prevBest;
  const scores = store.get("tt_scores", []);
  scores.push(S.score);
  scores.sort((a, b) => b - a);
  store.set("tt_scores", scores.slice(0, 10));
  store.set("tt_missed", { ...missed });
  if (S.score > prevBest) store.set("tt_best", S.score);
  if (S.floor > prevFloor) store.set("tt_floor", S.floor);
  const unlockedAny = checkAndFireAchievements(true);

  $("overEmoji").innerHTML = isNewBest ? '<span class="trophy-bounce">🏆</span>' : "💥";
  $("oFloor").textContent = S.floor;
  $("newBest").textContent = isNewBest ? "🎉 NEW PERSONAL BEST!" : "";
  const all = rivals.map((r) => r[1]).concat([S.score]).sort((a, b) => b - a);
  $("rank").textContent = `You'd rank #${all.indexOf(S.score) + 1} on the demo leaderboard`;
  renderMissedList("missed", "addAll");
  lbRender($("lbOver"));
  show("over");
  animateCountUp($("oScore"), S.score, " pts");

  if (isNewBest) {
    burstConfetti("fireworks");
    playSfx("record", settings.audio);
    haptic("heavy");
  } else if (unlockedAny) {
    playSfx("achieve", settings.audio);
  }
}

$("addAll").onclick = () => {
  Object.keys(S.missedList).forEach(addToDeck);
  renderMissedList("missed", "addAll");
};
$("lAddAll").onclick = () => {
  Object.keys(S.missedList).forEach(addToDeck);
  renderMissedList("lMissed", "lAddAll");
};
$("playBtn").onclick = $("againBtn").onclick = startGame;
$("lAgain").onclick = startLearn;

// ---------- Stats & Achievements screen ----------
const STAT_META = {
  expert: ["🌟 Experts", "var(--success)", "Always getting these right"],
  struggling: ["⚠️ Struggling", "var(--error)", "Keep practicing these"],
  learning: ["📖 Learning", "var(--warning)", "Getting there"],
  new: ["🆕 Not seen yet", "var(--muted-foreground)", ""],
};

function renderAchievementsGrid() {
  const unlockedCount = Object.keys(achievements).length;
  $("achHeaderCount").textContent = `${unlockedCount} / ${ACHIEVEMENTS.length} unlocked`;
  $("achGrid").innerHTML = ACHIEVEMENTS.map((a) => {
    const won = Boolean(achievements[a.id]);
    return `<div class="rounded-xl p-2.5 border ${
      won
        ? "border-amber-400/70 bg-amber-500/10"
        : "border-[var(--border)] bg-[var(--background)]/40 opacity-55"
    } flex items-start gap-2">
      <div class="text-2xl leading-none shrink-0">${won ? a.icon : "🔒"}</div>
      <div class="min-w-0">
        <div class="text-xs font-bold leading-tight ${won ? "text-[var(--foreground)]" : "text-[var(--muted-foreground)]"}">${a.title}</div>
        <div class="text-xs text-[var(--muted-foreground)] leading-snug mt-0.5">${a.desc}</div>
      </div>
    </div>`;
  }).join("");
}

function renderDailyStreakCard() {
  const el = $("dailyStreakCard");
  if (!el) return;
  const st = getStreakState(dailyStreak);
  const statusText = st.playedToday
    ? "Played today ✓"
    : st.atRisk
      ? "Play today to keep your streak!"
      : "Play a round today to start!";
  const statusColor = st.playedToday
    ? "var(--success)"
    : st.atRisk
      ? "var(--warning)"
      : "var(--muted-foreground)";
  el.innerHTML = `
    <div class="flex items-center justify-between gap-2">
      <div class="font-bold text-sm">🔥 Daily Streak</div>
      <span class="text-xs font-semibold" style="color:${statusColor}">${statusText}</span>
    </div>
    <div class="grid grid-cols-2 gap-2 text-center">
      <div class="rounded-xl p-2.5 bg-[var(--card-subtle)] border border-[var(--border)]">
        <div class="text-2xl font-extrabold text-[var(--primary)]">${st.current}</div>
        <div class="text-xs text-[var(--muted-foreground)]">Current days</div>
      </div>
      <div class="rounded-xl p-2.5 bg-[var(--card-subtle)] border border-[var(--border)]">
        <div class="text-2xl font-extrabold text-[var(--gold)]">${st.best}</div>
        <div class="text-xs text-[var(--muted-foreground)]">Best streak</div>
      </div>
    </div>
    <div class="grid grid-cols-7 gap-1.5 pt-1">
      ${st.days
        .map(
          (d) => `<div class="flex flex-col items-center gap-1">
            <div class="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border ${
              d.played
                ? "bg-[var(--success)] text-white border-[var(--success)]"
                : d.isToday
                  ? "bg-[var(--card-subtle)] border-[var(--warning)] text-[var(--foreground)]"
                  : "bg-[var(--card-subtle)] border-[var(--border)] text-[var(--muted-foreground)] opacity-60"
            }">${d.played ? "🔥" : "·"}</div>
            <span class="text-[10px] font-semibold ${d.isToday ? "text-[var(--foreground)]" : "text-[var(--muted-foreground)]"}">${d.label}</span>
          </div>`
        )
        .join("")}
    </div>
  `;
}

function renderStats() {
  renderDailyStreakCard();
  renderAchievementsGrid();
  $("statLevels").innerHTML = lvlBars();
  const groups = { expert: [], struggling: [], learning: [], new: [] };
  W.forEach((w) => groups[wordStatus(stats, w[0])].push(w));
  $("statSum").innerHTML = ["expert", "learning", "struggling", "new"]
    .map(
      (k) =>
        `<div class="bg-[var(--card)] border border-[var(--border)] rounded-lg py-2"><div class="text-lg font-bold" style="color:${STAT_META[k][1]}">${groups[k].length}</div><div class="text-[var(--muted-foreground)]">${k}</div></div>`
    )
    .join("");
  $("statBar").innerHTML = ["expert", "learning", "struggling", "new"]
    .map(
      (k) =>
        `<div style="width:${(groups[k].length / W.length) * 100}%;background:${STAT_META[k][1]};opacity:${k === "new" ? 0.3 : 1}"></div>`
    )
    .join("");
  const order = ["struggling", "expert", "learning", "new"];
  $("statLists").innerHTML = order
    .map((k) => {
      const g = groups[k];
      if (!g.length) return "";
      if (k === "new") return `<div class="text-xs text-[var(--muted-foreground)]">🆕 ${g.length} words not seen yet</div>`;
      g.sort((a, b) => stats[a[0]].correct / stats[a[0]].seen - stats[b[0]].correct / stats[b[0]].seen);
      return `<div class="bg-[var(--card)] border border-[var(--border)] rounded-xl p-3">
        <div class="font-semibold">${STAT_META[k][0]} (${g.length})</div><div class="text-xs text-[var(--muted-foreground)] mb-2">${STAT_META[k][2]}</div>
        <div class="space-y-1">${g
          .map((w) => {
            const st = stats[w[0]];
            const pct = Math.round((st.correct / st.seen) * 100);
            return `<div class="flex items-center justify-between text-sm gap-2"><div class="min-w-0"><span class="text-lg">${w[0]}</span> <span class="text-[var(--muted-foreground)]">${w[1]} · ${w[2]}</span></div><div class="shrink-0 text-xs" style="color:${STAT_META[k][1]}">${pct}% (${st.correct}/${st.seen})</div></div>`;
          })
          .join("")}</div>
        ${k === "struggling" ? '<button id="addStrug" class="mt-2 w-full text-xs py-2 rounded border border-[var(--border)]">➕ Add all to flashcards</button>' : ""}
      </div>`;
    })
    .join("");
  const b = $("addStrug");
  if (b) {
    b.onclick = () => {
      groups.struggling.forEach((w) => addToDeck(w[0]));
      b.textContent = "✓ Added to flashcards";
    };
  }
}

$("statsBtn").onclick = () => {
  renderStats();
  show("stats");
};
$("resetStats").onclick = () => {
  if (confirm("Reset all word progress?")) {
    stats = {};
    qcount = 0;
    store.set("tt_stats", stats);
    store.set("tt_q", 0);
    renderStats();
  }
};

// ---------- Flashcards ----------
let fcMode = "mine";
let fcQueue = [];
let fcWord = null;
let fcFlipped = false;
let fcTotal = 0;
let fcDone = 0;
const INTERVALS = [0, 60e3 * 10, 60e3 * 60 * 24, 60e3 * 60 * 24 * 3, 60e3 * 60 * 24 * 7];

function fcBuild() {
  if (fcMode === "mine") {
    const d = getDeckData();
    const now = Date.now();
    fcQueue = Object.keys(d)
      .filter((h) => d[h].due <= now)
      .map(byHanzi)
      .filter(Boolean)
      .sort(() => Math.random() - 0.5);
    $("deckMine").style.background = "var(--primary)";
    $("deckMine").style.color = "var(--primary-foreground)";
    $("deckAll").style.background = "transparent";
    $("deckAll").style.color = "inherit";
  } else {
    fcQueue = [...W].sort(() => Math.random() - 0.5);
    $("deckAll").style.background = "var(--primary)";
    $("deckAll").style.color = "var(--primary-foreground)";
    $("deckMine").style.background = "transparent";
    $("deckMine").style.color = "inherit";
  }
  fcTotal = fcQueue.length;
  fcDone = 0;
}

function fcNext() {
  fcWord = fcQueue.shift() || null;
  fcFlipped = false;
  fcRender();
  if (fcWord) speak(fcWord[0], settings.audio);
}

function fcRender(keepFlip) {
  if (!fcWord) {
    $("fcArea").classList.add("hidden");
    $("fcEmpty").classList.remove("hidden");
    $("fcEmpty").textContent =
      fcMode === "mine"
        ? getDeckKeys().length
          ? "🎉 All caught up! Come back later for your next review."
          : "Your deck is empty. Add missed words after a run, or switch to “All words”."
        : "Deck finished!";
    return;
  }
  $("fcArea").classList.remove("hidden");
  $("fcEmpty").classList.add("hidden");
  $("fcProg").textContent = `${fcDone}/${fcTotal} reviewed`;
  const w = fcWord;
  $("fcPy").textContent = settings.pinyin || fcFlipped ? w[1] : "";
  $("fcFront").textContent = w[0];
  $("fcBack").classList.toggle("hidden", !fcFlipped);
  $("fcBack").textContent = w[2];
  $("fcHint").style.display = fcFlipped ? "none" : "";
  const inD = getDeckKeys().includes(w[0]);
  $("fcAdd").textContent = inD ? "✓ In my deck (tap to remove)" : "➕ Add to my deck";
  $("fcCard").classList.remove("flip");
  void $("fcCard").offsetWidth;
  if (!keepFlip) $("fcCard").classList.add("flip");
}

$("fcCard").onclick = () => {
  if (!fcWord) return;
  fcFlipped = !fcFlipped;
  fcRender();
  if (fcFlipped) speak(fcWord[0], settings.audio);
};

function fcGrade(good) {
  if (!fcWord) return;
  if (fcMode === "mine") {
    const d = getDeckData();
    const h = fcWord[0];
    if (d[h]) {
      d[h].box = good ? Math.min(4, d[h].box + 1) : 0;
      d[h].due = Date.now() + INTERVALS[d[h].box];
      store.set("tt_deck", d);
    }
  }
  if (good) fcDone++;
  else fcQueue.push(fcWord);
  markPlayedToday();
  playSfx(good ? "good" : "bad", settings.audio);
  fcNext();
}

$("fcGood").onclick = () => fcGrade(true);
$("fcAgain").onclick = () => fcGrade(false);
$("fcAdd").onclick = () => {
  if (!fcWord) return;
  const h = fcWord[0];
  getDeckKeys().includes(h) ? removeFromDeck(h) : addToDeck(h);
  fcRender(true);
};
$("deckMine").onclick = () => {
  fcMode = "mine";
  fcBuild();
  fcNext();
};
$("deckAll").onclick = () => {
  fcMode = "all";
  fcBuild();
  fcNext();
};
$("cardsBtn").onclick = () => {
  unlockAudio();
  fcMode = getDeckKeys().length ? "mine" : "all";
  fcBuild();
  show("cards");
  fcNext();
};

const tutorial = createTutorialController({
  modalEl: $("tutorialModal"),
  store,
  speak,
  playSfx,
  unlockAudio,
  onStartLearn: startLearn,
  onStartChallenge: startGame,
});

$("replayTutorial").onclick = () => {
  closeSettingsModal();
  tutorial.open(0);
};

syncSettingsUI();
home(false);
if (settings.reminderEnabled) {
  applyReminder(false);
} else {
  $("reminderStatus").textContent = "Daily reminder is off.";
}
if (shouldShowTutorial(store)) {
  tutorial.open(0);
}

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
