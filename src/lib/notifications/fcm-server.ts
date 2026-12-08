import admin from "firebase-admin";

let initialized = false;

function ensureFirebaseAdmin(): boolean {
  if (initialized) return true;
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) return false;

  try {
    const serviceAccount = JSON.parse(raw) as admin.ServiceAccount;
    if (admin.apps.length === 0) {
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
      });
    }
    initialized = true;
    return true;
  } catch {
    return false;
  }
}

export async function sendFcmPushToTokens(
  tokens: string[],
  payload: { title: string; body: string; link?: string }
): Promise<boolean> {
  if (tokens.length === 0) return false;
  if (!ensureFirebaseAdmin()) return false;

  try {
    const res = await admin.messaging().sendEachForMulticast({
      tokens,
      notification: {
        title: payload.title,
        body: payload.body,
      },
      webpush: payload.link
        ? {
            fcmOptions: {
              link: payload.link,
            },
          }
        : undefined,
    });
    return res.successCount > 0;
  } catch {
    return false;
  }
}
