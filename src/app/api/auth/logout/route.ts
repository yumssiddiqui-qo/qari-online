import { NextResponse } from "next/server";
import { clearAuthCookies, getCookieTokens } from "@/lib/auth/cookies";
import { hashOpaqueToken } from "@/lib/auth/crypto";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";

export async function POST() {
  const { refreshToken } = await getCookieTokens();
  if (refreshToken && isSupabaseConfigured()) {
    try {
      const admin = getSupabaseAdmin();
      await admin
        .from("sessions")
        .update({ revoked_at: new Date().toISOString() })
        .eq("refresh_token_hash", hashOpaqueToken(refreshToken));
    } catch {
      // continue clearing cookies
    }
  }

  const res = NextResponse.json({ ok: true });
  clearAuthCookies(res);
  return res;
}
