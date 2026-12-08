import { NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";
import { generateOpaqueToken, hashOpaqueToken, hashPassword } from "@/lib/auth/crypto";
import { signAccessJwt } from "@/lib/auth/jwt";
import { setAuthCookies } from "@/lib/auth/cookies";
import { checkRateLimit, getClientIp } from "@/lib/auth/rate-limit";
import { verifySameOrigin } from "@/lib/auth/guards";
import { sendTransactionalEmail } from "@/lib/email/mailer";
import { notifySuperAdmins } from "@/lib/notifications/dispatch";
import { slugify } from "@/lib/utils";

const childSchema = z.object({
  displayName: z.string().trim().min(1).max(80),
  age: z.coerce.number().int().min(3).max(18),
  level: z.enum(["Beginner", "Nazra", "Tajweed", "Hifz", "Arabic"]),
  goal: z.string().trim().min(2).max(200),
});

const signupSchema = z.object({
  role: z.enum(["STUDENT", "TEACHER"]), // Strictly reject SUPER_ADMIN
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(180),
  password: z.string().min(8).max(128),
  timezone: z.string().min(1).max(80).default("UTC"),
  preferredCurrency: z.enum(["USD", "GBP", "CAD", "AUD", "AED"]).default("USD"),
  accountType: z.enum(["ADULT", "PARENT"]).default("ADULT"),
  parentalConsentAccepted: z.boolean().optional(),
  children: z.array(childSchema).max(10).optional(),
  gender: z.enum(["MALE", "FEMALE"]).optional(),
  languages: z.array(z.string()).optional(),
  specialties: z.array(z.string()).optional(),
  anonymousChatId: z.string().optional(),
});

export async function POST(req: Request) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rl = await checkRateLimit(`signup:${ip}`, 8, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many signup attempts. Please try again later." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  try {
    const body = await req.json();
    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const d = parsed.data;
    if (d.role === "STUDENT" && d.accountType === "PARENT" && !d.parentalConsentAccepted) {
      return NextResponse.json(
        { error: "Verifiable parental consent is required for child profiles." },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { error: "Database is not configured. Add Supabase credentials in .env." },
        { status: 503 }
      );
    }

    const admin = getSupabaseAdmin();
    const email = d.email.toLowerCase();

    const { data: existing } = await admin
      .from("users")
      .select("id")
      .eq("email", email)
      .maybeSingle();

    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(d.password);
    const { data: user, error: userErr } = await admin
      .from("users")
      .insert({
        email,
        password_hash: passwordHash,
        full_name: d.fullName,
        role: d.role,
        status: "ACTIVE",
        email_verified: false,
        timezone: d.timezone,
        preferred_currency: d.preferredCurrency,
      })
      .select("id, email, full_name, role")
      .single();

    if (userErr || !user) {
      return NextResponse.json({ error: "Could not create user." }, { status: 500 });
    }

    await admin.from("notification_preferences").insert({ user_id: user.id });

    if (d.role === "STUDENT") {
      const { data: student, error: stuErr } = await admin
        .from("students")
        .insert({
          user_id: user.id,
          account_type: d.accountType,
          parental_consent_accepted: Boolean(d.parentalConsentAccepted),
          parental_consent_at: d.parentalConsentAccepted ? new Date().toISOString() : null,
          parental_consent_ip: d.parentalConsentAccepted ? ip : null,
        })
        .select("id")
        .single();

      if (stuErr || !student) {
        return NextResponse.json({ error: "Could not initialize student profile." }, { status: 500 });
      }

      if (d.accountType === "PARENT" && d.children && d.children.length > 0) {
        await admin.from("children").insert(
          d.children.map((c) => ({
            student_id: student.id,
            display_name: c.displayName,
            age: c.age,
            level: c.level,
            goal: c.goal,
          }))
        );
      }
    } else {
      const uniqueSlug = `${slugify(d.fullName) || "qari"}-${user.id.slice(0, 6)}`;
      await admin.from("teachers").insert({
        user_id: user.id,
        slug: uniqueSlug,
        gender: d.gender || "MALE",
        languages: d.languages?.length ? d.languages : ["English", "Arabic"],
        specialties: d.specialties?.length ? d.specialties : ["Nazra", "Tajweed"],
        status: "PENDING_KYC",
      });

      await notifySuperAdmins({
        type: "NEW_TEACHER_SIGNUP",
        title: "New Teacher Registration",
        body: `${d.fullName} (${email}) signed up as a teacher and is awaiting KYC completion.`,
        actionUrl: "/app/admin",
      });
    }

    // Merge anonymous chat session into this user
    if (d.anonymousChatId) {
      await admin
        .from("chat_sessions")
        .update({ user_id: user.id, visitor_name: d.fullName })
        .eq("anonymous_id", d.anonymousChatId)
        .is("user_id", null);
    }

    // Email verification token
    const verifyToken = generateOpaqueToken(24);
    await admin.from("auth_tokens").insert({
      user_id: user.id,
      token_hash: hashOpaqueToken(verifyToken),
      purpose: "EMAIL_VERIFY",
      expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    });

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    await sendTransactionalEmail({
      to: email,
      subject: "Verify your Qari Online email",
      html: `<p>Assalamu Alaikum ${d.fullName},</p><p>Verify your email by clicking: <a href="${appUrl}/verify-email?token=${verifyToken}">Verify Email</a></p>`,
    });

    // Issue JWT + Refresh session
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

    const redirectTo = d.role === "TEACHER" ? "/app/teacher/onboarding" : "/app/student";
    const res = NextResponse.json({
      ok: true,
      user: { id: user.id, email: user.email, role: user.role, fullName: user.full_name },
      redirectTo,
    });
    setAuthCookies(res, accessJwt, refreshToken, csrfToken);
    return res;
  } catch {
    return NextResponse.json({ error: "Signup error" }, { status: 500 });
  }
}
