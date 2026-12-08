"use client";

import { initializeApp, getApps } from "firebase/app";
import { getMessaging, getToken, isSupported } from "firebase/messaging";

export async function requestAndRegisterFcmToken(): Promise<{
  ok: boolean;
  reason?: string;
}> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return { ok: false, reason: "Browser notifications are unsupported." };
  }

  const supported = await isSupported().catch(() => false);
  if (!supported) {
    return { ok: false, reason: "Firebase Messaging requires HTTPS or installed PWA on iOS." };
  }

  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    return { ok: false, reason: "Notification permission was denied." };
  }

  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const messagingSenderId = process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID;
  const appId = process.env.NEXT_PUBLIC_FIREBASE_APP_ID;
  const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;

  if (!apiKey || !projectId || !messagingSenderId || !appId || !vapidKey) {
    return { ok: false, reason: "Firebase Web Push keys are not configured in .env." };
  }

  const app =
    getApps().length > 0
      ? getApps()[0]
      : initializeApp({ apiKey, projectId, messagingSenderId, appId });

  const messaging = getMessaging(app);
  const reg = await navigator.serviceWorker.ready;
  const token = await getToken(messaging, {
    vapidKey,
    serviceWorkerRegistration: reg,
  });

  if (!token) return { ok: false, reason: "Could not obtain FCM registration token." };

  const res = await fetch("/api/notifications", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "REGISTER_PUSH", token }),
  });

  return { ok: res.ok };
}
