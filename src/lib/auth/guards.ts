import { NextResponse } from "next/server";
import { getCurrentUser, type AuthenticatedUser } from "@/lib/auth/session";
import type { AppRole } from "@/lib/auth/jwt";
import { getSupabaseAdmin } from "@/lib/supabase/server";

export async function requireApiUser(
  allowedRoles?: AppRole[],
  opts?: { allowDuringImpersonation?: boolean }
): Promise<{ user: AuthenticatedUser } | { error: NextResponse }> {
  const user = await getCurrentUser();
  if (!user) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }

  if (user.isImpersonating && !opts?.allowDuringImpersonation) {
    return {
      error: NextResponse.json(
        { error: "Read-only impersonation mode: mutations are disabled." },
        { status: 403 }
      ),
    };
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }

  return { user };
}

export function verifySameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true; // non-browser / same-origin fetch without Origin
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  try {
    const reqOrigin = new URL(origin).origin;
    const expectedOrigin = new URL(appUrl).origin;
    return reqOrigin === expectedOrigin || reqOrigin.startsWith("http://localhost") || reqOrigin.startsWith("http://127.0.0.1");
  } catch {
    return false;
  }
}

export async function recordAuditLog({
  actorUserId,
  action,
  targetTable,
  targetId,
  details = {},
  ipAddress,
}: {
  actorUserId: string;
  action: string;
  targetTable: string;
  targetId?: string | null;
  details?: Record<string, unknown>;
  ipAddress?: string;
}) {
  try {
    const admin = getSupabaseAdmin();
    await admin.from("audit_log").insert({
      actor_user_id: actorUserId,
      action,
      target_table: targetTable,
      target_id: targetId || null,
      details,
      ip_address: ipAddress || null,
    });
  } catch {
    // non-fatal audit insert
  }
}
