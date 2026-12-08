import { NextResponse } from "next/server";
import { clearAuthCookies, getCookieTokens, setAuthCookies } from "@/lib/auth/cookies";
import { generateOpaqueToken, hashOpaqueToken } from "@/lib/auth/crypto";
import { signAccessJwt } from "@/lib/auth/jwt";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";

export async function POST() {
  const { refreshToken } = await getCookieTokens();
  if (!refreshToken || !isSupabaseConfigured()) {
    return NextResponse.json({ error: "No refresh session" }, { status: 401 });
  }

  const admin = getSupabaseAdmin();
  const tokenHash = hashOpaqueToken(refreshToken);
  const { data: session } = await admin
    .from("sessions")
    .select("id, user_id, family_id, expires_at, revoked_at")
    .eq("refresh_token_hash", tokenHash)
    .maybeSingle();

  if (!session) {
    const res = NextResponse.json({ error: "Invalid session" }, { status: 401 });
    clearAuthCookies(res);
    return res;
  }

  // Reuse detection: if already revoked, revoke entire family
  if (session.revoked_at) {
    await admin
      .from("sessions")
      .update({ revoked_at: new Date().toISOString() })
      .eq("family_id", session.family_id);
    const res = NextResponse.json({ error: "Session compromised; please sign in again" }, { status: 401 });
    clearAuthCookies(res);
    return res;
  }

  if (new Date(session.expires_at).getTime() < Date.now()) {
    const res = NextResponse.json({ error: "Session expired" }, { status: 401 });
    clearAuthCookies(res);
    return res;
  }

  const { data: user } = await admin
    .from("users")
    .select("id, email, full_name, role, status")
    .eq("id", session.user_id)
    .maybeSingle();

  if (!user || user.status === "SUSPENDED" || user.status === "DELETED") {
    const res = NextResponse.json({ error: "Account unavailable" }, { status: 403 });
    clearAuthCookies(res);
    return res;
  }

  // Rotate refresh token
  await admin
    .from("sessions")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", session.id);

  const nextRefresh = generateOpaqueToken(32);
  const nextCsrf = generateOpaqueToken(16);
  await admin.from("sessions").insert({
    user_id: user.id,
    family_id: session.family_id,
    refresh_token_hash: hashOpaqueToken(nextRefresh),
    expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
  });

  const accessJwt = await signAccessJwt({
    user_id: user.id,
    role: user.role,
    email: user.email,
    full_name: user.full_name,
  });

  const res = NextResponse.json({ ok: true });
  setAuthCookies(res, accessJwt, nextRefresh, nextCsrf);
  return res;
}
