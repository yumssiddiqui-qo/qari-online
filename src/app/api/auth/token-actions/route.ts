import { NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";
import { generateOpaqueToken, hashOpaqueToken, hashPassword } from "@/lib/auth/crypto";
import { sendTransactionalEmail } from "@/lib/email/mailer";

const verifySchema = z.object({ token: z.string().min(10) });
const forgotSchema = z.object({ email: z.string().email() });
const resetSchema = z.object({ token: z.string().min(10), password: z.string().min(8).max(128) });

export async function POST(req: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "DB not configured" }, { status: 503 });
  }
  const admin = getSupabaseAdmin();
  const body = await req.json();

  if (body.action === "verify-email") {
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid token" }, { status: 400 });

    const { data: tok } = await admin
      .from("auth_tokens")
      .select("id, user_id, expires_at, used_at")
      .eq("token_hash", hashOpaqueToken(parsed.data.token))
      .eq("purpose", "EMAIL_VERIFY")
      .maybeSingle();

    if (!tok || tok.used_at || new Date(tok.expires_at).getTime() < Date.now()) {
      return NextResponse.json({ error: "Verification link expired or invalid" }, { status: 400 });
    }

    await admin
      .from("users")
      .update({ email_verified: true, email_verified_at: new Date().toISOString() })
      .eq("id", tok.user_id);
    await admin.from("auth_tokens").update({ used_at: new Date().toISOString() }).eq("id", tok.id);
    return NextResponse.json({ ok: true });
  }

  if (body.action === "forgot-password") {
    const parsed = forgotSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ ok: true });

    const { data: user } = await admin
      .from("users")
      .select("id, email, full_name")
      .eq("email", parsed.data.email.toLowerCase())
      .maybeSingle();

    if (user) {
      const token = generateOpaqueToken(24);
      await admin.from("auth_tokens").insert({
        user_id: user.id,
        token_hash: hashOpaqueToken(token),
        purpose: "PASSWORD_RESET",
        expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      });
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
      await sendTransactionalEmail({
        to: user.email,
        subject: "Reset your Qari Online password",
        html: `<p>Assalamu Alaikum ${user.full_name},</p><p>Reset your password: <a href="${appUrl}/forgot-password?token=${token}">Reset Password</a></p>`,
      });
    }
    return NextResponse.json({ ok: true });
  }

  if (body.action === "reset-password") {
    const parsed = resetSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid reset payload" }, { status: 400 });

    const { data: tok } = await admin
      .from("auth_tokens")
      .select("id, user_id, expires_at, used_at")
      .eq("token_hash", hashOpaqueToken(parsed.data.token))
      .eq("purpose", "PASSWORD_RESET")
      .maybeSingle();

    if (!tok || tok.used_at || new Date(tok.expires_at).getTime() < Date.now()) {
      return NextResponse.json({ error: "Reset link expired or invalid" }, { status: 400 });
    }

    const newHash = await hashPassword(parsed.data.password);
    await admin.from("users").update({ password_hash: newHash }).eq("id", tok.user_id);
    await admin.from("auth_tokens").update({ used_at: new Date().toISOString() }).eq("id", tok.id);
    // Revoke active sessions after password reset
    await admin.from("sessions").update({ revoked_at: new Date().toISOString() }).eq("user_id", tok.user_id);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
}
