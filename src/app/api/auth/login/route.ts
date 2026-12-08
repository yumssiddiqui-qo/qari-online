import { NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";
import { generateOpaqueToken, hashOpaqueToken, verifyPassword } from "@/lib/auth/crypto";
import { signAccessJwt } from "@/lib/auth/jwt";
import { setAuthCookies } from "@/lib/auth/cookies";
import { checkRateLimit, getClientIp } from "@/lib/auth/rate-limit";
import { verifySameOrigin } from "@/lib/auth/guards";

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1).max(128),
  anonymousChatId: z.string().optional(),
});

export async function POST(req: Request) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rlIp = await checkRateLimit(`login:${ip}`, 12, 15 * 60 * 1000);
  if (!rlIp.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please wait 15 minutes." },
      { status: 429, headers: { "Retry-After": String(rlIp.retryAfterSec) } }
    );
  }

  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 400 });
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json({ error: "Database not configured" }, { status: 503 });
    }

    const email = parsed.data.email.toLowerCase();
    const rlEmail = await checkRateLimit(`login-email:${email}`, 8, 15 * 60 * 1000);
    if (!rlEmail.allowed) {
      return NextResponse.json(
        { error: "Too many login attempts for this account. Try again later." },
        { status: 429, headers: { "Retry-After": String(rlEmail.retryAfterSec) } }
      );
    }

    const admin = getSupabaseAdmin();
    const { data: user } = await admin
      .from("users")
      .select("id, email, full_name, password_hash, role, status")
      .eq("email", email)
      .maybeSingle();

    if (!user || !(await verifyPassword(user.password_hash, parsed.data.password))) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    if (user.status === "SUSPENDED" || user.status === "DELETED") {
      return NextResponse.json({ error: "Account is suspended or inactive." }, { status: 403 });
    }

    await admin
      .from("users")
      .update({ last_login_at: new Date().toISOString() })
      .eq("id", user.id);

    if (parsed.data.anonymousChatId) {
      await admin
        .from("chat_sessions")
        .update({ user_id: user.id, visitor_name: user.full_name })
        .eq("anonymous_id", parsed.data.anonymousChatId)
        .is("user_id", null);
    }

    const refreshToken = generateOpaqueToken(32);
    const csrfToken = generateOpaqueToken(16);
    await admin.from("sessions").insert({
      user_id: user.id,
      refresh_token_hash: hashOpaqueToken(refreshToken),
      user_agent: req.headers.get("user-agent") || null,
      ip_address: ip,
      expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    });

    const accessJwt = await signAccessJwt({
      user_id: user.id,
      role: user.role,
      email: user.email,
      full_name: user.full_name,
    });

    const redirectTo =
      user.role === "SUPER_ADMIN"
        ? "/app/admin"
        : user.role === "TEACHER"
          ? "/app/teacher"
          : "/app/student";

    const res = NextResponse.json({
      ok: true,
      user: { id: user.id, email: user.email, role: user.role, fullName: user.full_name },
      redirectTo,
    });
    setAuthCookies(res, accessJwt, refreshToken, csrfToken);
    return res;
  } catch {
    return NextResponse.json({ error: "Login failed" }, { status: 500 });
  }
}
