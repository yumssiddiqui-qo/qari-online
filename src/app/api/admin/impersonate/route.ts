import { NextResponse } from "next/server";
import { IMPERSONATE_COOKIE } from "@/lib/auth/cookies";
import { requireApiUser, recordAuditLog } from "@/lib/auth/guards";
import { getCurrentUser } from "@/lib/auth/session";
import { getCookieTokens } from "@/lib/auth/cookies";
import { verifyAccessJwt } from "@/lib/auth/jwt";
import { getSupabaseAdmin } from "@/lib/supabase/server";

export async function POST(req: Request) {
  const { targetUserId } = (await req.json()) as { targetUserId?: string | null };

  // Exiting impersonation
  if (!targetUserId) {
    const { accessToken } = await getCookieTokens();
    const claims = accessToken ? await verifyAccessJwt(accessToken) : null;
    if (!claims || claims.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const res = NextResponse.json({ ok: true, impersonating: false });
    res.cookies.delete(IMPERSONATE_COOKIE);
    return res;
  }

  const current = await getCurrentUser();
  if (!current || (current.role !== "SUPER_ADMIN" && !current.impersonatedByAdminId)) {
    const auth = await requireApiUser(["SUPER_ADMIN"]);
    if ("error" in auth) return auth.error;
  }

  const adminId = current?.impersonatedByAdminId || current?.id;
  if (!adminId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const admin = getSupabaseAdmin();
  const { data: target } = await admin
    .from("users")
    .select("id, role")
    .eq("id", targetUserId)
    .single();

  if (!target || target.role === "SUPER_ADMIN") {
    return NextResponse.json({ error: "Cannot impersonate this user" }, { status: 400 });
  }

  await recordAuditLog({
    actorUserId: adminId,
    action: "IMPERSONATE_READ_ONLY_START",
    targetTable: "users",
    targetId: target.id,
  });

  const res = NextResponse.json({ ok: true, impersonating: true, role: target.role });
  res.cookies.set(IMPERSONATE_COOKIE, target.id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60, // 1 hour
  });
  return res;
}
