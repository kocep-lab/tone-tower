# 🏯 Tone Tower

An addictive Mandarin learning game. Web + Android.

## Modes
- **🏆 Challenge mode** – endless timed multiple choice. Correct answers add time, streaks multiply the score, floors get harder, power-ups (50/50, freeze). Ranked on a leaderboard (demo data for now).
- **🎓 Learning mode** – 20-question sessions, no timer, no leaderboard. Spaced repetition: a word comes back after a growing number of questions; after 12 correct in a row it counts as mastered and only reappears rarely for a retest. Progress per HSK level (1–3).
- **🗂️ Flashcards** – add missed words to your deck, review with Again / Got it.
- **📊 My progress** – experts vs struggling words, mastery by HSK level.
- Settings: audio on/off, pinyin on/off.

## Try it on your phone
- **Web / installable (PWA):** https://kocep-lab.github.io/tone-tower/ → open in Chrome → menu → *Add to Home screen*.
- **Android APK:** download `tone-tower.apk` from the [latest release](https://github.com/kocep-lab/tone-tower/releases/tag/latest) and install it (allow "install unknown apps" for your browser).

## Develop
```
npm run serve            # http://localhost:8080
npm run words            # regenerate web/words.js (see below)
```
Vocabulary: HSK 2.0 levels 1–3 from [drkameleon/complete-hsk-vocabulary](https://github.com/drkameleon/complete-hsk-vocabulary) (MIT), built by `scripts/build_words.py`.

CI: `pages.yml` deploys `web/` to GitHub Pages; `android.yml` wraps `web/` with Capacitor and publishes a debug APK to the `latest` release.

## Known limitations
- Leaderboard is demo data (backend planned: Supabase/Firebase).
- Spoken audio uses the device's text-to-speech; it needs a Chinese voice installed.

## Audio
Word pronunciations are pre-generated into `web/audio/*.ogg` with the open-source [Piper](https://github.com/rhasspy/piper) `zh_CN-huayan-medium` voice (`scripts/build_audio.py`), so audio works on any device without installing a Chinese voice. If a recording is missing, the app falls back to the device's text-to-speech.
