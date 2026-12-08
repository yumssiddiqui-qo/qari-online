import Stripe from "stripe";
import type { SupportedCurrency } from "@/lib/utils";

export interface CheckoutInput {
  studentId: string;
  userEmail: string;
  planId: string;
  planName: string;
  amountCents: number;
  currency: SupportedCurrency;
  classesPerMonth: number;
  successUrl: string;
  cancelUrl: string;
}

export interface CheckoutResult {
  mode: "stripe" | "demo";
  checkoutUrl: string;
  providerPaymentId: string;
}

export interface PaymentAdapter {
  createSubscriptionCheckout(input: CheckoutInput): Promise<CheckoutResult>;
  refundPayment(providerPaymentId: string, amountCents?: number): Promise<{ ok: boolean }>;
}

class StripePaymentAdapter implements PaymentAdapter {
  private stripe: Stripe | null = null;

  constructor() {
    const key = process.env.STRIPE_SECRET_KEY;
    if (key && !key.includes("replace_me") && key.startsWith("sk_")) {
      this.stripe = new Stripe(key);
    }
  }

  async createSubscriptionCheckout(input: CheckoutInput): Promise<CheckoutResult> {
    if (!this.stripe) {
      // Pluggable local/staging fallback when Stripe test keys are not configured
      const demoId = `demo_pay_${Date.now()}`;
      return {
        mode: "demo",
        checkoutUrl: `${input.successUrl}?demo_payment=${demoId}&plan_id=${input.planId}`,
        providerPaymentId: demoId,
      };
    }

    const session = await this.stripe.checkout.sessions.create({
      mode: "subscription",
      customer_email: input.userEmail,
      line_items: [
        {
          price_data: {
            currency: input.currency.toLowerCase(),
            product_data: {
              name: `Qari Online — ${input.planName} Plan`,
              description: `${input.classesPerMonth} live 1-on-1 Quran classes per month`,
            },
            unit_amount: input.amountCents,
            recurring: { interval: "month" },
          },
          quantity: 1,
        },
      ],
      metadata: {
        studentId: input.studentId,
        planId: input.planId,
        classesPerMonth: String(input.classesPerMonth),
      },
      success_url: `${input.successUrl}?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: input.cancelUrl,
    });

    return {
      mode: "stripe",
      checkoutUrl: session.url || input.successUrl,
      providerPaymentId: session.id,
    };
  }

  async refundPayment(providerPaymentId: string, amountCents?: number): Promise<{ ok: boolean }> {
    if (!this.stripe || providerPaymentId.startsWith("demo_")) {
      return { ok: true };
    }
    try {
      await this.stripe.refunds.create({
        payment_intent: providerPaymentId,
        ...(amountCents ? { amount: amountCents } : {}),
      });
      return { ok: true };
    } catch {
      return { ok: false };
    }
  }
}

export const paymentAdapter: PaymentAdapter = new StripePaymentAdapter();
