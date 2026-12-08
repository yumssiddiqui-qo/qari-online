import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth/guards";
import { getSupabaseAdmin } from "@/lib/supabase/server";

export async function POST(req: Request) {
  const auth = await requireApiUser(undefined, { allowDuringImpersonation: false });
  if ("error" in auth) return auth.error;

  const body = (await req.json()) as {
    action?: "MARK_READ" | "UPDATE_PREFS" | "REGISTER_PUSH";
    notificationId?: string;
    token?: string;
    prefs?: Record<string, boolean>;
  };

  const admin = getSupabaseAdmin();

  if (body.action === "MARK_READ") {
    if (body.notificationId) {
      await admin
        .from("notifications")
        .update({ read_at: new Date().toISOString() })
        .eq("id", body.notificationId)
        .eq("user_id", auth.user.id);
    } else {
      await admin
        .from("notifications")
        .update({ read_at: new Date().toISOString() })
        .eq("user_id", auth.user.id)
        .is("read_at", null);
    }
    return NextResponse.json({ ok: true });
  }

  if (body.action === "UPDATE_PREFS" && body.prefs) {
    await admin
      .from("notification_preferences")
      .upsert(
        {
          user_id: auth.user.id,
          class_reminders: Boolean(body.prefs.class_reminders),
          homework_updates: Boolean(body.prefs.homework_updates),
          booking_updates: Boolean(body.prefs.booking_updates),
          billing_alerts: Boolean(body.prefs.billing_alerts),
          marketing_updates: Boolean(body.prefs.marketing_updates),
          push_enabled: Boolean(body.prefs.push_enabled),
          email_enabled: Boolean(body.prefs.email_enabled),
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" }
      );
    return NextResponse.json({ ok: true });
  }

  if (body.action === "REGISTER_PUSH" && body.token) {
    await admin.from("push_tokens").upsert(
      {
        user_id: auth.user.id,
        token: body.token,
        platform: "web",
        user_agent: req.headers.get("user-agent") || null,
        last_seen_at: new Date().toISOString(),
      },
      { onConflict: "token" }
    );
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unsupported notification action" }, { status: 400 });
}
