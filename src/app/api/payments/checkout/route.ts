import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth/guards";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { paymentAdapter } from "@/lib/payments/adapter";
import type { SupportedCurrency } from "@/lib/utils";

const checkoutSchema = z.object({
  planSlug: z.string().min(1),
  currency: z.enum(["USD", "GBP", "CAD", "AUD", "AED"]).default("USD"),
});

export async function POST(req: Request) {
  const auth = await requireApiUser(["STUDENT"]);
  if ("error" in auth) return auth.error;

  const body = await req.json();
  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid plan selection" }, { status: 400 });
  }

  const admin = getSupabaseAdmin();
  const { data: student } = await admin
    .from("students")
    .select("id")
    .eq("user_id", auth.user.id)
    .single();

  if (!student) {
    return NextResponse.json({ error: "Student profile missing" }, { status: 404 });
  }

  const { data: plan } = await admin
    .from("plans")
    .select("*")
    .eq("slug", parsed.data.planSlug)
    .eq("is_active", true)
    .single();

  if (!plan) {
    return NextResponse.json({ error: "Plan not found" }, { status: 404 });
  }

  const currency = parsed.data.currency as SupportedCurrency;
  const countryPrices = (plan.country_prices || {}) as Record<string, number>;
  const amountCents =
    typeof countryPrices[currency] === "number"
      ? countryPrices[currency]
      : plan.monthly_price_usd_cents;

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const checkout = await paymentAdapter.createSubscriptionCheckout({
    studentId: student.id,
    userEmail: auth.user.email,
    planId: plan.id,
    planName: plan.name,
    amountCents,
    currency,
    classesPerMonth: plan.classes_per_month,
    successUrl: `${appUrl}/app/student/plans`,
    cancelUrl: `${appUrl}/app/student/plans?cancelled=1`,
  });

  // In demo mode (when Stripe keys are unset), immediately activate subscription & payment record
  if (checkout.mode === "demo") {
    const periodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    const { data: sub } = await admin
      .from("subscriptions")
      .insert({
        student_id: student.id,
        plan_id: plan.id,
        status: "ACTIVE",
        currency,
        amount_cents: amountCents,
        classes_remaining: plan.classes_per_month,
        current_period_end: periodEnd,
      })
      .select("id")
      .single();

    await admin.from("payments").insert({
      student_id: student.id,
      subscription_id: sub?.id || null,
      amount_cents: amountCents,
      currency,
      status: "SUCCEEDED",
      provider: "stripe-demo",
      provider_payment_id: checkout.providerPaymentId,
    });
  }

  return NextResponse.json({
    ok: true,
    mode: checkout.mode,
    checkoutUrl: checkout.checkoutUrl,
  });
}
