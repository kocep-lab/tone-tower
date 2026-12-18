export const TUTORIAL_KEY = "tt_onboarded";

export const TUTORIAL_STEPS = [
  { id: "welcome", title: "Welcome to Tone Tower" },
  { id: "practice", title: "Try a quick question" },
  { id: "tools", title: "Power-ups & Streaks" },
  { id: "modes", title: "Pick your mode" },
];

export function shouldShowTutorial(store) {
  return !store.get(TUTORIAL_KEY, false);
}

const PRACTICE_Q = {
  hanzi: "你好",
  pinyin: "nǐ hǎo",
  answer: "Hello",
  options: ["Hello", "Thank you", "Goodbye", "Water"],
};

export function createTutorialController({
  modalEl,
  store,
  speak,
  playSfx,
  unlockAudio,
  onStartLearn,
  onStartChallenge,
}) {
  let step = 0;
  let practiceSolved = false;

  const isOpen = () => !modalEl.classList.contains("hidden");

  function markDone() {
    store.set(TUTORIAL_KEY, true);
  }

  function close(save = true) {
    if (save) markDone();
    modalEl.classList.add("hidden");
  }

  function open(startStep = 0) {
    step = Math.max(0, Math.min(TUTORIAL_STEPS.length - 1, startStep));
    practiceSolved = false;
    modalEl.classList.remove("hidden");
    render();
  }

  function dotsHtml() {
    return TUTORIAL_STEPS.map(
      (_, i) =>
        `<span class="tut-dot ${i === step ? "tut-dot-active" : ""}" aria-hidden="true"></span>`
    ).join("");
  }

  function bodyHtml() {
    if (step === 0) {
      return `
        <div class="text-center space-y-2">
          <div class="w-16 h-16 mx-auto rounded-2xl bg-[var(--card-subtle)] border border-[var(--border-strong)] flex items-center justify-center shadow-sm">
            <svg class="w-11 h-11" viewBox="0 0 32 32" fill="none" aria-hidden="true">
              <path d="M16 3 L18 7 H14 Z" fill="#f59e0b"/>
              <path d="M7 13 Q12 12 16 7 Q20 12 25 13 L23 15 H9 Z" fill="#e14d3a"/>
              <rect x="10" y="15" width="12" height="4" fill="#fde8c8"/>
              <path d="M5 21 Q11 20 16 17 Q21 20 27 21 L24 23 H8 Z" fill="#e14d3a"/>
              <rect x="8" y="23" width="16" height="6" rx="1" fill="#c93322"/>
              <rect x="14" y="25" width="4" height="4" rx="1" fill="#fde68a"/>
            </svg>
          </div>
          <h2 class="text-xl font-extrabold">Welcome to Tone Tower!</h2>
          <p class="text-xs text-[var(--muted-foreground)]">Learn everyday Mandarin by climbing as high as you can.</p>
        </div>
        <div class="space-y-2.5 pt-1">
          <div class="flex items-start gap-3 p-2.5 rounded-xl bg-[var(--card-subtle)] border border-[var(--border)]">
            <span class="text-xl leading-none mt-0.5">⏱️</span>
            <div class="text-xs leading-relaxed">
              <b class="text-[var(--foreground)]">Beat the clock</b> — Every correct answer adds bonus time. Fast answers add even more!
            </div>
          </div>
          <div class="flex items-start gap-3 p-2.5 rounded-xl bg-[var(--card-subtle)] border border-[var(--border)]">
            <span class="text-xl leading-none mt-0.5">❤️</span>
            <div class="text-xs leading-relaxed">
              <b class="text-[var(--foreground)]">3 lives per climb</b> — Three mistakes or running out of time ends your run.
            </div>
          </div>
          <div class="flex items-start gap-3 p-2.5 rounded-xl bg-[var(--card-subtle)] border border-[var(--border)]">
            <span class="text-xl leading-none mt-0.5">⬆️</span>
            <div class="text-xs leading-relaxed">
              <b class="text-[var(--foreground)]">Climb floors</b> — Every 5 correct answers takes you up a floor and unlocks new words.
            </div>
          </div>
        </div>
      `;
    }

    if (step === 1) {
      return `
        <div class="text-center space-y-1">
          <div class="text-xs font-bold uppercase tracking-wider text-[var(--gold)]">Interactive Practice</div>
          <h2 class="text-xl font-extrabold">Try your first word!</h2>
          <p class="text-xs text-[var(--muted-foreground)]">Tap the English meaning below (tap 🔊 to hear it).</p>
        </div>
        <div class="chinese-card rounded-2xl p-4 text-center">
          <div class="py text-sm relative z-10">${PRACTICE_Q.pinyin}</div>
          <div class="text-5xl font-bold my-1 relative z-10">${PRACTICE_Q.hanzi}</div>
          <button id="tutSpeak" type="button" class="relative z-10 mt-1.5 px-3.5 py-1 rounded-full bg-[var(--card-subtle)] border border-[var(--border)] text-xs font-semibold text-[var(--link)] active:scale-95 transition">🔊 Hear it</button>
        </div>
        <div id="tutOpts" class="grid grid-cols-2 gap-2.5">
          ${PRACTICE_Q.options
            .map(
              (opt) =>
                `<button type="button" data-tut-opt="${opt}" class="opt py-3 px-2 rounded-xl border border-[var(--border)] bg-[var(--card-subtle)] text-sm font-semibold">${opt}</button>`
            )
            .join("")}
        </div>
        <div id="tutFeedback" class="text-center text-xs font-semibold min-h-[1.25rem] text-[var(--muted-foreground)]">
          ${practiceSolved ? "🎉 Nice! +100 pts · +1.5s added to your timer!" : "Pick the right meaning to test it out"}
        </div>
      `;
    }

    if (step === 2) {
      return `
        <div class="text-center space-y-1">
          <div class="text-2xl">⚡</div>
          <h2 class="text-xl font-extrabold">Power-ups &amp; Controls</h2>
          <p class="text-xs text-[var(--muted-foreground)]">Handy tools while you climb the tower.</p>
        </div>
        <div class="space-y-2.5 pt-1">
          <div class="flex items-start gap-3 p-2.5 rounded-xl bg-[var(--card-subtle)] border border-[var(--border)]">
            <span class="text-lg leading-none mt-0.5">✂️</span>
            <div class="text-xs leading-relaxed">
              <b>50/50 &amp; ❄️ Freeze</b> — Cut 2 wrong choices or pause the timer for 5s. Earn +1 of each every 5 floors!
            </div>
          </div>
          <div class="flex items-start gap-3 p-2.5 rounded-xl bg-[var(--card-subtle)] border border-[var(--border)]">
            <span class="text-lg leading-none mt-0.5">拼</span>
            <div class="text-xs leading-relaxed">
              <b>Pinyin &amp; Audio toggles</b> — Tap <b>🔊</b> or <b>拼</b> right on the card anytime. Change voice &amp; speed in ⚙️ Settings.
            </div>
          </div>
          <div class="flex items-start gap-3 p-2.5 rounded-xl bg-[var(--card-subtle)] border border-[var(--border)]">
            <span class="text-lg leading-none mt-0.5">🔥</span>
            <div class="text-xs leading-relaxed">
              <b>Streaks &amp; Badges</b> — Chain correct answers for score multipliers and unlock 12 achievement badges!
            </div>
          </div>
        </div>
      `;
    }

    return `
      <div class="text-center space-y-1">
        <div class="text-2xl">🚀</div>
        <h2 class="text-xl font-extrabold">Ready to climb?</h2>
        <p class="text-xs text-[var(--muted-foreground)]">Pick how you want to start — you can switch anytime.</p>
      </div>
      <div class="space-y-2.5 pt-1">
        <button id="tutStartLearn" type="button" class="btn-3d btn-learn w-full py-3 px-3.5 rounded-2xl text-left flex items-center gap-3">
          <span class="text-2xl leading-none">🎓</span>
          <span class="flex-1 min-w-0">
            <span class="block text-sm font-extrabold">Start Learning Mode <span class="text-[11px] font-semibold opacity-90">(Recommended)</span></span>
            <span class="block text-xs opacity-90 mt-0.5">Easiest words first · 12 in a row masters a word</span>
          </span>
        </button>
        <button id="tutStartChallenge" type="button" class="btn-3d btn-challenge w-full py-3 px-3.5 rounded-2xl text-left flex items-center gap-3">
          <span class="text-2xl leading-none">🏆</span>
          <span class="flex-1 min-w-0">
            <span class="block text-sm font-extrabold">Start Challenge Mode</span>
            <span class="block text-xs opacity-90 mt-0.5">Endless timed climb · ranked on the leaderboard</span>
          </span>
        </button>
        <div class="text-center text-xs text-[var(--muted-foreground)] pt-1">
          Missed words can be saved to <b>🗂️ Flashcards</b> after any run.
        </div>
      </div>
    `;
  }

  function render() {
    const isLast = step === TUTORIAL_STEPS.length - 1;
    modalEl.innerHTML = `
      <div class="modal-sheet p-5 space-y-4 text-left">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-1.5">${dotsHtml()}</div>
          <button id="tutSkip" type="button" class="text-xs font-semibold text-[var(--muted-foreground)] px-2 py-1 rounded-lg hover:bg-[var(--card-subtle)]">
            ${isLast ? "Explore Home" : "Skip"}
          </button>
        </div>

        <div class="space-y-3">${bodyHtml()}</div>

        ${
          isLast
            ? `<div class="flex items-center justify-between pt-1">
                <button id="tutBack" type="button" class="px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--card-subtle)] text-sm font-semibold">← Back</button>
                <button id="tutDone" type="button" class="px-4 py-2 rounded-xl border border-[var(--border)] text-sm font-semibold text-[var(--muted-foreground)]">Go to Home</button>
              </div>`
            : `<div class="flex items-center justify-between gap-2 pt-1">
                <button id="tutBack" type="button" class="px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--card-subtle)] text-sm font-semibold ${step === 0 ? "invisible" : ""}">← Back</button>
                <button id="tutNext" type="button" class="btn-3d btn-challenge flex-1 max-w-[180px] py-2.5 px-4 rounded-xl text-sm font-extrabold text-center">
                  ${step === 1 && practiceSolved ? "Awesome! Next →" : "Next →"}
                </button>
              </div>`
        }
      </div>
    `;

    const skipBtn = modalEl.querySelector("#tutSkip");
    if (skipBtn) skipBtn.onclick = () => close(true);

    const backBtn = modalEl.querySelector("#tutBack");
    if (backBtn) {
      backBtn.onclick = () => {
        if (step > 0) {
          step--;
          render();
        }
      };
    }

    const nextBtn = modalEl.querySelector("#tutNext");
    if (nextBtn) {
      nextBtn.onclick = () => {
        if (step < TUTORIAL_STEPS.length - 1) {
          step++;
          render();
        }
      };
    }

    const doneBtn = modalEl.querySelector("#tutDone");
    if (doneBtn) doneBtn.onclick = () => close(true);

    const speakBtn = modalEl.querySelector("#tutSpeak");
    if (speakBtn) {
      speakBtn.onclick = () => {
        unlockAudio();
        speak(PRACTICE_Q.hanzi, true);
      };
    }

    const optBtns = modalEl.querySelectorAll("[data-tut-opt]");
    optBtns.forEach((btn) => {
      if (practiceSolved && btn.dataset.tutOpt === PRACTICE_Q.answer) {
        btn.classList.add("border-[var(--success)]", "bg-[var(--success)]/20");
      }
      btn.onclick = () => {
        unlockAudio();
        const picked = btn.dataset.tutOpt;
        const fb = modalEl.querySelector("#tutFeedback");
        if (picked === PRACTICE_Q.answer) {
          practiceSolved = true;
          playSfx("good", true);
          btn.classList.add("border-[var(--success)]", "bg-[var(--success)]/20");
          if (fb) {
            fb.textContent = "🎉 Nice! +100 pts · +1.5s added to your timer!";
            fb.style.color = "var(--success)";
          }
          if (nextBtn) nextBtn.textContent = "Awesome! Next →";
        } else {
          playSfx("bad", true);
          btn.classList.add("border-[var(--error)]", "bg-[var(--error)]/20", "shake");
          if (fb) {
            fb.textContent = 'Not quite — 你好 (nǐ hǎo) means "Hello". Try again!';
            fb.style.color = "var(--error)";
          }
        }
      };
    });

    const startLearnBtn = modalEl.querySelector("#tutStartLearn");
    if (startLearnBtn) {
      startLearnBtn.onclick = () => {
        close(true);
        onStartLearn();
      };
    }

    const startChallengeBtn = modalEl.querySelector("#tutStartChallenge");
    if (startChallengeBtn) {
      startChallengeBtn.onclick = () => {
        close(true);
        onStartChallenge();
      };
    }
  }

  modalEl.onclick = (e) => {
    if (e.target === modalEl) close(true);
  };

  return { open, close, isOpen };
}
