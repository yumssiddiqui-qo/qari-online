import { getCookieTokens } from "@/lib/auth/cookies";
import { verifyAccessJwt, type AppRole } from "@/lib/auth/jwt";
import { hashOpaqueToken } from "@/lib/auth/crypto";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";
import type { SupportedCurrency } from "@/lib/utils";

export interface AuthenticatedUser {
  id: string;
  email: string;
  fullName: string;
  role: AppRole;
  status: string;
  emailVerified: boolean;
  timezone: string;
  preferredCurrency: SupportedCurrency;
  isImpersonating?: boolean;
  impersonatedByAdminId?: string;
}

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const { accessToken, refreshToken, impersonateUserId } = await getCookieTokens();

  let userId: string | null = null;
  if (accessToken) {
    const claims = await verifyAccessJwt(accessToken);
    if (claims) userId = claims.user_id;
  }

  if (!userId && refreshToken && isSupabaseConfigured()) {
    const tokenHash = hashOpaqueToken(refreshToken);
    const admin = getSupabaseAdmin();
    const { data: session } = await admin
      .from("sessions")
      .select("user_id, expires_at, revoked_at")
      .eq("refresh_token_hash", tokenHash)
      .maybeSingle();

    if (session && !session.revoked_at && new Date(session.expires_at).getTime() > Date.now()) {
      userId = session.user_id;
    }
  }

  if (!userId || !isSupabaseConfigured()) return null;

  const admin = getSupabaseAdmin();
  const { data: user } = await admin
    .from("users")
    .select("id, email, full_name, role, status, email_verified, timezone, preferred_currency")
    .eq("id", userId)
    .maybeSingle();

  if (!user || user.status === "SUSPENDED" || user.status === "DELETED") return null;

  // Read-only admin impersonation check
  if (user.role === "SUPER_ADMIN" && impersonateUserId) {
    const { data: target } = await admin
      .from("users")
      .select("id, email, full_name, role, status, email_verified, timezone, preferred_currency")
      .eq("id", impersonateUserId)
      .maybeSingle();

    if (target && target.role !== "SUPER_ADMIN") {
      return {
        id: target.id,
        email: target.email,
        fullName: target.full_name,
        role: target.role,
        status: target.status,
        emailVerified: target.email_verified,
        timezone: target.timezone || "UTC",
        preferredCurrency: (target.preferred_currency || "USD") as SupportedCurrency,
        isImpersonating: true,
        impersonatedByAdminId: user.id,
      };
    }
  }

  return {
    id: user.id,
    email: user.email,
    fullName: user.full_name,
    role: user.role,
    status: user.status,
    emailVerified: user.email_verified,
    timezone: user.timezone || "UTC",
    preferredCurrency: (user.preferred_currency || "USD") as SupportedCurrency,
  };
}
