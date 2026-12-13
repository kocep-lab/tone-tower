let actx = null;
let sharedAudio = null;

export function unlockAudio() {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === "suspended") actx.resume();
  } catch {
    // Ignore AudioContext errors in restricted environments
  }
  return actx;
}

function beep(freq, start, dur, type = "sine", vol = 0.14) {
  const c = unlockAudio();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  o.connect(g);
  g.connect(c.destination);
  const t = c.currentTime + start;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.start(t);
  o.stop(t + dur);
}

export function playSfx(kind, enabled) {
  if (!enabled) return;
  if (kind === "good") {
    beep(660, 0, 0.1);
    beep(880, 0.09, 0.15);
  } else if (kind === "bad") {
    beep(260, 0, 0.12, "triangle", 0.12);
    beep(190, 0.1, 0.16, "triangle", 0.12);
  } else if (kind === "up") {
    beep(523, 0, 0.1);
    beep(659, 0.1, 0.1);
    beep(784, 0.2, 0.18);
  }
}

function speakTTSFallback(text) {
  if (!("speechSynthesis" in window)) return;
  try {
    speechSynthesis.cancel();
    if (speechSynthesis.paused) speechSynthesis.resume();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "zh-CN";
    u.rate = 0.82;
    u.volume = 1;
    setTimeout(() => speechSynthesis.speak(u), 50);
  } catch {
    // Ignore TTS fallback errors
  }
}

export function stopSpeech() {
  try {
    if ("speechSynthesis" in window) speechSynthesis.cancel();
  } catch {}
  try {
    if (sharedAudio) {
      sharedAudio.pause();
      sharedAudio.currentTime = 0;
    }
  } catch {}
}

/**
 * Reuses a single HTMLAudioElement to prevent decoder leaks on Android WebView.
 * Plays bundled non-clipping OGG audio; falls back to device TTS if missing.
 */
export function speakWord(hanzi, enabled) {
  if (!enabled || !hanzi) return;
  unlockAudio();
  try {
    if (!sharedAudio) {
      sharedAudio = new Audio();
      sharedAudio.preload = "auto";
    }
    sharedAudio.pause();
    sharedAudio.onerror = () => speakTTSFallback(hanzi);
    sharedAudio.src = `audio/${encodeURIComponent(hanzi)}.ogg`;
    sharedAudio.volume = 1;
    const pr = sharedAudio.play();
    if (pr && pr.catch) {
      pr.catch(() => speakTTSFallback(hanzi));
    }
  } catch {
    speakTTSFallback(hanzi);
  }
}
