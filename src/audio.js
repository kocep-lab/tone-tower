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
  } else if (kind === "streak") {
    beep(587.3, 0, 0.09, "triangle", 0.15);
    beep(739.9, 0.07, 0.09, "triangle", 0.15);
    beep(880, 0.14, 0.11, "triangle", 0.16);
    beep(1174.6, 0.22, 0.24, "sine", 0.18);
  } else if (kind === "master") {
    beep(659.3, 0, 0.1, "sine", 0.14);
    beep(830.6, 0.08, 0.1, "sine", 0.14);
    beep(987.8, 0.16, 0.12, "sine", 0.15);
    beep(1318.5, 0.25, 0.28, "sine", 0.17);
  } else if (kind === "record" || kind === "achieve") {
    beep(523.3, 0, 0.1, "triangle", 0.16);
    beep(659.3, 0.08, 0.1, "triangle", 0.16);
    beep(784.0, 0.16, 0.11, "triangle", 0.17);
    beep(1046.5, 0.25, 0.34, "triangle", 0.19);
    beep(1318.5, 0.33, 0.28, "sine", 0.13);
  }
}

function speakTTSFallback(text, speed = 1) {
  if (!("speechSynthesis" in window)) return;
  try {
    speechSynthesis.cancel();
    if (speechSynthesis.paused) speechSynthesis.resume();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "zh-CN";
    u.rate = Math.max(0.5, Math.min(1.5, 0.82 * speed));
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
 * Plays bundled Microsoft Neural MP3 audio for the selected voice & speed;
 * falls back to device TTS if a clip is missing.
 */
export function speakWord(hanzi, enabled, { voice = "male", speed = 1 } = {}) {
  if (!enabled || !hanzi) return;
  unlockAudio();
  const safeVoice = voice === "female" ? "female" : "male";
  const safeSpeed = Math.max(0.6, Math.min(1.5, Number(speed) || 1));
  try {
    if (!sharedAudio) {
      sharedAudio = new Audio();
      sharedAudio.preload = "auto";
    }
    sharedAudio.pause();
    sharedAudio.onerror = () => speakTTSFallback(hanzi, safeSpeed);
    sharedAudio.src = `audio/${safeVoice}/${encodeURIComponent(hanzi)}.mp3`;
    sharedAudio.volume = 1;
    sharedAudio.preservesPitch = true;
    sharedAudio.mozPreservesPitch = true;
    sharedAudio.webkitPreservesPitch = true;
    sharedAudio.playbackRate = safeSpeed;
    const pr = sharedAudio.play();
    if (pr && pr.catch) {
      pr.catch(() => speakTTSFallback(hanzi, safeSpeed));
    }
  } catch {
    speakTTSFallback(hanzi, safeSpeed);
  }
}
