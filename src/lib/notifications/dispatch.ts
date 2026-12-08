import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";
import { sendTransactionalEmail } from "@/lib/email/mailer";
import { sendFcmPushToTokens } from "@/lib/notifications/fcm-server";

export async function dispatchNotification({
  userId,
  type,
  title,
  body,
  actionUrl,
  metadata = {},
  emailAddress,
}: {
  userId: string;
  type: string;
  title: string;
  body: string;
  actionUrl?: string;
  metadata?: Record<string, unknown>;
  emailAddress?: string;
}) {
  if (!isSupabaseConfigured()) return;
  const admin = getSupabaseAdmin();

  const { data: prefs } = await admin
    .from("notification_preferences")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  const { data: notif } = await admin
    .from("notifications")
    .insert({
      user_id: userId,
      type,
      title,
      body,
      action_url: actionUrl || null,
      metadata,
    })
    .select("id")
    .single();

  // Attempt FCM web push if enabled
  let pushSent = false;
  if (prefs?.push_enabled !== false) {
    const { data: tokens } = await admin
      .from("push_tokens")
      .select("token")
      .eq("user_id", userId);

    if (tokens && tokens.length > 0) {
      pushSent = await sendFcmPushToTokens(
        tokens.map((t) => t.token),
        { title, body, link: actionUrl || "/app" }
      );
      if (pushSent && notif?.id) {
        await admin.from("notifications").update({ sent_push: true }).eq("id", notif.id);
      }
    }
  }

  // Email fallback when push isn't delivered or email is enabled
  if (prefs?.email_enabled !== false && (!pushSent || type.includes("KYC") || type.includes("PAYMENT"))) {
    let targetEmail = emailAddress;
    if (!targetEmail) {
      const { data: u } = await admin.from("users").select("email").eq("id", userId).maybeSingle();
      targetEmail = u?.email;
    }
    if (targetEmail) {
      const res = await sendTransactionalEmail({
        to: targetEmail,
        subject: `[Qari Online] ${title}`,
        html: `<p>${body}</p>${actionUrl ? `<p><a href="${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}${actionUrl}">Open in Qari Online</a></p>` : ""}`,
      });
      if (res.sent && notif?.id) {
        await admin.from("notifications").update({ sent_email: true }).eq("id", notif.id);
      }
    }
  }
}

export async function notifySuperAdmins({
  type,
  title,
  body,
  actionUrl = "/app/admin",
  metadata = {},
}: {
  type: string;
  title: string;
  body: string;
  actionUrl?: string;
  metadata?: Record<string, unknown>;
}) {
  if (!isSupabaseConfigured()) return;
  const admin = getSupabaseAdmin();
  const { data: admins } = await admin
    .from("users")
    .select("id, email")
    .eq("role", "SUPER_ADMIN");

  if (!admins) return;
  await Promise.all(
    admins.map((a) =>
      dispatchNotification({
        userId: a.id,
        type,
        title,
        body,
        actionUrl,
        metadata,
        emailAddress: a.email,
      })
    )
  );
}
