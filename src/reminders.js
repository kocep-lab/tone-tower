import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";

export const REMINDER_ID = 1001;
const TEST_NOTIFICATION_ID = 1002;
const CHANNEL_ID = "tone-tower-reminders";

let webTimer = null;

export function parseTime(hhmm = "19:00") {
  const m = String(hhmm || "").match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return { hour: 19, minute: 0 };
  const hour = Math.max(0, Math.min(23, Number(m[1])));
  const minute = Math.max(0, Math.min(59, Number(m[2])));
  return { hour, minute };
}

export function formatTimeLabel(hhmm = "19:00") {
  const { hour, minute } = parseTime(hhmm);
  const suffix = hour >= 12 ? "PM" : "AM";
  const h12 = hour % 12 || 12;
  return `${h12}:${String(minute).padStart(2, "0")} ${suffix}`;
}

export function buildReminderCopy(streakDays = 0) {
  if (streakDays >= 2) {
    return {
      title: `🔥 Keep your ${streakDays}-day streak alive!`,
      body: "Climb a few floors in Tone Tower to keep your Mandarin streak going.",
    };
  }
  return {
    title: "🏮 Time to climb Tone Tower!",
    body: "Play a quick 2-minute round of Mandarin tones today.",
  };
}

function isNative() {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

async function ensureChannel() {
  try {
    await LocalNotifications.createChannel({
      id: CHANNEL_ID,
      name: "Daily Practice Reminders",
      description: "Daily Mandarin practice & streak reminders for Tone Tower",
      importance: 4,
      vibration: true,
    });
  } catch {
    // Channel creation is Android-only; ignore elsewhere
  }
}

function clearWebTimer() {
  if (webTimer !== null) {
    clearTimeout(webTimer);
    webTimer = null;
  }
}

function msUntilNext(hour, minute) {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, minute, 0, 0);
  if (next.getTime() <= now.getTime()) {
    next.setDate(next.getDate() + 1);
  }
  return next.getTime() - now.getTime();
}

export async function syncDailyReminder({
  enabled,
  time = "19:00",
  streakDays = 0,
  requestPermission = false,
}) {
  const { hour, minute } = parseTime(time);
  const label = formatTimeLabel(time);
  const { title, body } = buildReminderCopy(streakDays);

  if (isNative()) {
    try {
      await LocalNotifications.cancel({ notifications: [{ id: REMINDER_ID }] });
    } catch {}

    if (!enabled) {
      return { ok: true, status: "Daily reminder is off." };
    }

    try {
      let perm = await LocalNotifications.checkPermissions();
      if (perm.display !== "granted" && requestPermission) {
        perm = await LocalNotifications.requestPermissions();
      }
      if (perm.display !== "granted") {
        return {
          ok: false,
          denied: true,
          status: "Notifications blocked — allow them in phone settings.",
        };
      }
      await ensureChannel();
      await LocalNotifications.schedule({
        notifications: [
          {
            id: REMINDER_ID,
            title,
            body,
            channelId: CHANNEL_ID,
            schedule: {
              on: { hour, minute },
              repeats: true,
              allowWhileIdle: true,
            },
          },
        ],
      });
      return { ok: true, status: `Daily reminder set for ${label}.` };
    } catch {
      return { ok: false, status: "Could not schedule reminder on this device." };
    }
  }

  // Web / PWA fallback
  clearWebTimer();
  if (!enabled) {
    return { ok: true, status: "Daily reminder is off." };
  }
  if (typeof Notification === "undefined") {
    return {
      ok: false,
      status: "Browser notifications unavailable here — use the Android app for daily reminders.",
    };
  }
  let perm = Notification.permission;
  if (perm === "default" && requestPermission) {
    try {
      perm = await Notification.requestPermission();
    } catch {}
  }
  if (perm !== "granted") {
    return {
      ok: false,
      denied: perm === "denied",
      status: "Notifications blocked — allow them in browser settings.",
    };
  }

  const delay = msUntilNext(hour, minute);
  webTimer = setTimeout(() => {
    try {
      new Notification(title, { body, icon: "icon-192.png" });
    } catch {}
    syncDailyReminder({ enabled: true, time, streakDays, requestPermission: false });
  }, Math.min(delay, 2147483647));

  return {
    ok: true,
    status: `Reminder set for ${label} (Android app delivers even when closed).`,
  };
}

export async function sendTestReminder(streakDays = 0) {
  const { title, body } = buildReminderCopy(streakDays);
  if (isNative()) {
    try {
      let perm = await LocalNotifications.checkPermissions();
      if (perm.display !== "granted") {
        perm = await LocalNotifications.requestPermissions();
      }
      if (perm.display !== "granted") {
        return { ok: false, status: "Notifications blocked — allow them in phone settings." };
      }
      await ensureChannel();
      await LocalNotifications.schedule({
        notifications: [
          {
            id: TEST_NOTIFICATION_ID,
            title,
            body,
            channelId: CHANNEL_ID,
            schedule: { at: new Date(Date.now() + 2000), allowWhileIdle: true },
          },
        ],
      });
      return { ok: true, status: "Test reminder arriving in 2 seconds…" };
    } catch {
      return { ok: false, status: "Could not send test notification." };
    }
  }

  if (typeof Notification === "undefined") {
    return { ok: false, status: "Notifications aren't supported in this browser." };
  }
  let perm = Notification.permission;
  if (perm === "default") {
    try {
      perm = await Notification.requestPermission();
    } catch {}
  }
  if (perm !== "granted") {
    return { ok: false, status: "Notifications blocked — allow them in browser settings." };
  }
  try {
    new Notification(title, { body, icon: "icon-192.png" });
    return { ok: true, status: "Test notification sent!" };
  } catch {
    return { ok: false, status: "Could not show browser notification." };
  }
}
