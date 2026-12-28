# Uploading Tone Tower to Google Play Store

Everything needed for Google Play Console is ready in this repo and on the `latest` GitHub Release.

## 1. Files Ready to Upload

| Play Console Field | File / URL |
|---|---|
| **App Bundle (`.aab`)** | Download **`tone-tower-release.aab`** from https://github.com/kocep-lab/tone-tower/releases/tag/latest |
| **App Icon (512×512 PNG)** | `play-store/icon-512.png` |
| **Feature Graphic (1024×500 PNG)** | `play-store/feature-graphic.png` |
| **Phone Screenshots** | `play-store/screenshots/` (feel free to add 1–2 gameplay screenshots from your phone too!) |
| **Privacy Policy URL** | `https://kocep-lab.github.io/tone-tower/privacy.html` |

---

## 2. Store Listing Copy (Ready to Paste)

- **App name** (≤30 chars):
  `Tone Tower: Learn Mandarin`
- **Short description** (≤80 chars):
  `Climb the tower by mastering everyday Mandarin words, pinyin, and tones!`
- **Category**: `Education` (or `Games → Educational`)
- **Default language**: `English (United States)` or `English (Australia)`
- **Full description**:
  ```text
  Climb the pagoda and master everyday Mandarin Chinese!

  Tone Tower turns beginner Mandarin practice into a fast, engaging tower climb. Answer before the timer runs out—every right answer adds bonus time, and every 5 answers takes you up a floor with new HSK vocabulary.

  FEATURES
  • Two Ways to Climb:
    - Challenge Mode: Endless timed climb starting with HSK 1 basics and ramping up through HSK 2 & 3.
    - Learning Mode: Smart spaced-repetition schedule that introduces words easiest-first and brings missed words back until you master them (12 in a row!).
  • Clear Built-in Mandarin Audio: Studio-quality neural male and female Mandarin voices bundled offline—no internet needed. Adjust speech speed (0.8×, 1.0×, 1.2×) and toggle pinyin anytime.
  • Flashcards & Progress: Save missed words to your personal flashcard deck, track HSK 1–3 mastery, and unlock 12 achievement badges.
  • Daily Play Streak & Reminders: Build a daily study habit with a 7-day streak calendar and optional local daily reminder notifications.
  • Automatic Dark & Light Themes: Switches seamlessly between Lantern Night (dark) and Jade & Cream (light) based on your phone's appearance.
  • 100% Private & Offline: No ads, no account required, and zero data tracking.
  ```

---

## 3. Play Console Declarations (App Content)

- **Privacy Policy**: `https://kocep-lab.github.io/tone-tower/privacy.html`
- **Ads**: `No, my app does not contain ads`
- **App Access**: `All functionality is available without special access` (no login required)
- **Content Rating (IARC)**: Educational language quiz, no violence/gambling/user-generated content → rated **Everyone / PEGI 3**
- **Target Audience**: `13–15`, `16–17`, `18 and over` (selecting 13+ avoids extra Families Policy review hoops unless you specifically want to target under-13 kids)
- **Data Safety**:
  - Does your app collect or share any of the required user data types? → **No**
- **Notifications Permission (`POST_NOTIFICATIONS`)**: Used only when the user opts into the optional Daily Reminder in Settings.

---

## 4. Step-by-Step Upload Steps

1. Sign in to [Google Play Console](https://play.google.com/console) (one-time \$25 developer registration fee if you don't have an account yet).
2. Click **Create app** → enter **Tone Tower: Learn Mandarin**, choose **App** (or **Game**), **Free**, and accept declarations.
3. Under **Dashboard → Set up your app**, complete the checklist using the values in Sections 1–3 above.
4. Under **Test and release → Testing → Closed testing** *(required for new personal Play accounts: 12 testers opted in for 14 days before Production access)* or **Production** (for older/organization accounts):
   - Click **Create new release**
   - Let Google manage **Play App Signing** (click *Continue* — this is default and recommended; our `.aab` is signed with your dedicated upload key).
   - Upload **`tone-tower-release.aab`** downloaded from the GitHub `latest` release.
   - Add release notes (e.g. `Initial release of Tone Tower with HSK 1–3 vocabulary, offline neural Mandarin audio, flashcards, daily streaks, and optional reminders.`).
   - Click **Next → Save → Send for review**.

---

## 5. Signing Key Note

- Every future push to `main` automatically builds a new `tone-tower-release.aab` with an **incrementing `versionCode`** and the **exact same Play Store upload key** (stored in GitHub Actions secrets `ANDROID_RELEASE_KEYSTORE_*`).
- **Package ID**: `com.tonetower.app` (never change this once uploaded to Play Console).
- **Release Upload Key SHA-256**: `96:F3:C6:17:3E:37:A1:3F:62:44:4E:1B:83:A4:1B:AC:36:8B:30:4A:9E:A8:F5:48:2E:F2:4D:4E:72:CE:53:A3`
