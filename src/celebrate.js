const PALETTES = {
  gold: ["#fbbf24", "#f59e0b", "#fde68a", "#ffffff", "#f97316"],
  fire: ["#f97316", "#ef4444", "#fbbf24", "#fde047", "#fb7185"],
  emerald: ["#34d399", "#10b981", "#a7f3d0", "#fbbf24", "#ffffff"],
  cyan: ["#38bdf8", "#22d3ee", "#bae6fd", "#fbbf24"],
  mini: ["#fbbf24", "#34d399", "#60a5fa", "#f472b6"],
  fireworks: ["#fbbf24", "#f43f5e", "#22c55e", "#38bdf8", "#a855f7", "#ffffff"],
};

let canvas = null;
let ctx = null;
let particles = [];
let rafId = null;

function ensureCanvas() {
  if (canvas) return;
  canvas = document.createElement("canvas");
  canvas.id = "fxCanvas";
  canvas.style.cssText =
    "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:70;";
  document.body.appendChild(canvas);
  ctx = canvas.getContext("2d");
  const resize = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener("resize", resize);
}

function spawnBurst(x, y, count, colors, spread = 1) {
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.35 * spread;
    const speed = (3.5 + Math.random() * 7.5) * (0.75 + spread * 0.35);
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - Math.random() * 2,
      w: 5 + Math.random() * 6,
      h: 4 + Math.random() * 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.28,
      tilt: Math.random() * Math.PI * 2,
      vtilt: 0.12 + Math.random() * 0.18,
      life: 1,
      decay: 0.011 + Math.random() * 0.011,
      shape: Math.random() < 0.25 ? "circle" : "ribbon",
    });
  }
}

function stepParticles() {
  if (!ctx || !canvas) return;
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vx *= 0.982;
    p.vy = p.vy * 0.985 + 0.22; // gravity
    p.rot += p.vrot;
    p.tilt += p.vtilt;
    p.life -= p.decay;
    if (p.life <= 0 || p.y > window.innerHeight + 40) {
      particles.splice(i, 1);
      continue;
    }
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.25));
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    if (p.shape === "circle") {
      ctx.beginPath();
      ctx.arc(0, 0, p.w * 0.45, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const flutter = Math.max(0.25, Math.abs(Math.cos(p.tilt)));
      ctx.fillRect(-p.w / 2, (-p.h * flutter) / 2, p.w, p.h * flutter);
    }
    ctx.restore();
  }
  if (particles.length > 0) {
    rafId = requestAnimationFrame(stepParticles);
  } else {
    rafId = null;
  }
}

export function burstConfetti(preset = "gold") {
  if (!preset || preset === "none" || typeof window === "undefined") return;
  ensureCanvas();
  const w = window.innerWidth;
  const h = window.innerHeight;
  const colors = PALETTES[preset] || PALETTES.gold;

  if (preset === "mini") {
    spawnBurst(w * 0.5, h * 0.22, 24, colors, 0.9);
  } else if (preset === "cyan") {
    spawnBurst(w * 0.5, h * 0.25, 34, colors, 1.0);
  } else if (preset === "emerald") {
    spawnBurst(w * 0.5, h * 0.24, 46, colors, 1.1);
  } else if (preset === "fire") {
    spawnBurst(w * 0.5, h * 0.26, 54, colors, 1.15);
  } else if (preset === "fireworks") {
    spawnBurst(w * 0.25, h * 0.28, 38, colors, 1.2);
    spawnBurst(w * 0.75, h * 0.28, 38, colors, 1.2);
    setTimeout(() => {
      spawnBurst(w * 0.5, h * 0.2, 52, colors, 1.3);
      if (!rafId) rafId = requestAnimationFrame(stepParticles);
    }, 180);
  } else {
    // gold
    spawnBurst(w * 0.3, h * 0.22, 38, colors, 1.15);
    spawnBurst(w * 0.7, h * 0.22, 38, colors, 1.15);
  }

  if (!rafId) {
    rafId = requestAnimationFrame(stepParticles);
  }
}

export function haptic(kind = "light") {
  try {
    if (!navigator?.vibrate) return;
    if (kind === "heavy") navigator.vibrate([25, 40, 45]);
    else if (kind === "medium") navigator.vibrate(25);
    else navigator.vibrate(12);
  } catch {
    // Ignore unsupported vibration
  }
}

// ---------- Non-blocking Achievement & Milestone Banner Stack ----------
let bannerHost = null;

function ensureBannerHost() {
  if (bannerHost) return bannerHost;
  bannerHost = document.createElement("div");
  bannerHost.id = "achBannerHost";
  bannerHost.className = "ach-host";
  document.body.appendChild(bannerHost);
  return bannerHost;
}

export function showCelebrationBanner({
  kind = "streak",
  eyebrow = "",
  icon = "🔥",
  title = "",
  sub = "",
  duration = 1950,
}) {
  if (typeof document === "undefined") return;
  const host = ensureBannerHost();

  // Keep at most 2 banners visible so rapid combos stay crisp
  while (host.children.length >= 2) {
    host.firstElementChild.remove();
  }

  const el = document.createElement("div");
  el.className = `ach-banner ach-${kind}`;
  el.innerHTML = `
    <div class="ach-icon">${icon}</div>
    <div class="ach-body">
      ${eyebrow ? `<div class="ach-eyebrow">${eyebrow}</div>` : ""}
      <div class="ach-title">${title}</div>
      ${sub ? `<div class="ach-sub">${sub}</div>` : ""}
    </div>
  `;
  host.appendChild(el);

  setTimeout(() => {
    el.classList.add("ach-out");
    setTimeout(() => el.remove(), 280);
  }, duration);
}

// ---------- Floating +Score Pop ----------
export function spawnScoreFloat(anchorEl, text, isFast = false) {
  if (!anchorEl || typeof document === "undefined") return;
  const rect = anchorEl.getBoundingClientRect();
  const pop = document.createElement("div");
  pop.className = `score-float ${isFast ? "score-float-fast" : ""}`;
  pop.textContent = text;
  pop.style.left = `${rect.left + rect.width / 2}px`;
  pop.style.top = `${rect.top + 6}px`;
  document.body.appendChild(pop);
  setTimeout(() => pop.remove(), 700);
}

// ---------- Animated Score Roll-up on Game Over ----------
export function animateCountUp(el, target, suffix = " pts", durationMs = 650) {
  if (!el) return;
  const finalVal = Math.max(0, Math.round(Number(target) || 0));
  if (finalVal === 0 || typeof requestAnimationFrame === "undefined") {
    el.textContent = `${finalVal.toLocaleString()}${suffix}`;
    return;
  }
  const start = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - start) / durationMs);
    const eased = 1 - Math.pow(1 - t, 3);
    const curVal = Math.round(finalVal * eased);
    el.textContent = `${curVal.toLocaleString()}${suffix}`;
    if (t < 1) {
      requestAnimationFrame(step);
    } else {
      el.classList.remove("pop");
      void el.offsetWidth;
      el.classList.add("pop");
    }
  };
  requestAnimationFrame(step);
}
