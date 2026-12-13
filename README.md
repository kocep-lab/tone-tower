# 🏯 Tone Tower

An addictive Mandarin learning game for Web (PWA) and Android.

## Modes
- **🏆 Challenge mode** – endless timed multiple choice. Correct answers add time, streaks multiply the score, floors get harder, power-ups (50/50, freeze), plus listening-only questions. Ranked on a leaderboard (demo data for now).
- **🎓 Learning mode** – same endless timed climb, no leaderboard. Spaced repetition: words come back after a growing number of questions; after 12 correct in a row a word counts as mastered and only reappears rarely for a retest. Shows per-word mastery progress (`4 / 12`) and HSK 1–3 progress bars.
- **🗂️ Flashcards** – add missed words to your deck, review with Again / Got it.
- **📊 My progress** – experts vs struggling words, mastery by HSK level.
- Settings: audio on/off, pinyin on/off, build version info.

## Try it on your phone
- **Web / installable (PWA):** https://kocep-lab.github.io/tone-tower/ → open in Chrome → menu → *Add to Home screen*.
- **Android APK:** download `tone-tower.apk` from the [latest release](https://github.com/kocep-lab/tone-tower/releases/tag/latest) and install it (allow "install unknown apps" for your browser).

## Develop
```bash
npm ci
npm test          # run unit tests (node --test)
npm run dev       # Vite dev server
npm run build     # pre-compile Tailwind CSS + bundle to dist/
npm run words     # regenerate src/words.js from HSK dataset
```

## Vocabulary & Audio
- **Vocabulary:** 595 HSK 2.0 levels 1–3 words from [drkameleon/complete-hsk-vocabulary](https://github.com/drkameleon/complete-hsk-vocabulary) (MIT), built by `scripts/build_words.py`.
- **Audio:** Pre-generated Mandarin MP3 pronunciations in `public/audio/male/*.mp3` (`zh-CN-YunyangNeural`) and `public/audio/female/*.mp3` (`zh-CN-XiaoxiaoNeural`) via `edge-tts` (`scripts/build_audio.py`), with selectable voice and pitch-preserved speed (`0.8×` / `1.0×` / `1.2×`) in Settings. Falls back to device TTS if a file is missing.

## Backlog
See [BACKLOG.md](BACKLOG.md) for upcoming features (Daily Streak, Daily Challenge, and real online leaderboards + cloud sync).
