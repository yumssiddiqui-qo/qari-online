import { NextResponse } from "next/server";
import Stripe from "stripe";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";
import { dispatchNotification, notifySuperAdmins } from "@/lib/notifications/dispatch";

export async function POST(req: Request) {
  const sig = req.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const stripeKey = process.env.STRIPE_SECRET_KEY;

  if (!sig || !webhookSecret || !stripeKey || !isSupabaseConfigured()) {
    return NextResponse.json({ error: "Webhook not configured" }, { status: 400 });
  }

  const rawBody = await req.text();
  const stripe = new Stripe(stripeKey);

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, sig, webhookSecret);
  } catch {
    return NextResponse.json({ error: "Invalid Stripe signature" }, { status: 400 });
  }

  const admin = getSupabaseAdmin();

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const studentId = session.metadata?.studentId;
    const planId = session.metadata?.planId;
    const classesPerMonth = Number(session.metadata?.classesPerMonth || 4);

    if (studentId && planId) {
      const { data: sub } = await admin
        .from("subscriptions")
        .insert({
          student_id: studentId,
          plan_id: planId,
          status: "ACTIVE",
          currency: (session.currency || "usd").toUpperCase(),
          amount_cents: session.amount_total || 0,
          classes_remaining: classesPerMonth,
          current_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
          stripe_customer_id: String(session.customer || ""),
          stripe_subscription_id: String(session.subscription || ""),
        })
        .select("id")
        .single();

      await admin.from("payments").insert({
        student_id: studentId,
        subscription_id: sub?.id || null,
        amount_cents: session.amount_total || 0,
        currency: (session.currency || "usd").toUpperCase(),
        status: "SUCCEEDED",
        provider: "stripe",
        provider_payment_id: String(session.payment_intent || session.id),
      });
    }
  } else if (event.type === "invoice.payment_failed") {
    const invoice = event.data.object as Stripe.Invoice;
    const customerId = String(invoice.customer || "");
    const { data: sub } = await admin
      .from("subscriptions")
      .select("id, student_id")
      .eq("stripe_customer_id", customerId)
      .maybeSingle();

    if (sub) {
      await admin.from("subscriptions").update({ status: "PAST_DUE" }).eq("id", sub.id);
      const { data: stu } = await admin
        .from("students")
        .select("user_id")
        .eq("id", sub.student_id)
        .single();
      if (stu) {
        await dispatchNotification({
          userId: stu.user_id,
          type: "PAYMENT_FAILED",
          title: "Subscription Payment Failed",
          body: "Please update your payment method to avoid interrupting upcoming classes.",
          actionUrl: "/app/student/plans",
        });
      }
      await notifySuperAdmins({
        type: "FAILED_PAYMENT",
        title: "Subscription Payment Failed",
        body: `Customer ${customerId} failed renewal payment.`,
      });
    }
  }

  return NextResponse.json({ received: true });
}
