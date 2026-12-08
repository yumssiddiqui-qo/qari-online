"use client";

import { useState } from "react";
import Link from "next/link";
import { PlanCard, type PlanCardData } from "@/components/ui/plan-card";
import { Select } from "@/components/ui/input";
import { Card, NoticeBox } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { SupportedCurrency } from "@/lib/utils";

export function PricingClient({
  plans,
  initialCurrency = "USD",
}: {
  plans: PlanCardData[];
  initialCurrency?: SupportedCurrency;
}) {
  const [currency, setCurrency] = useState<SupportedCurrency>(initialCurrency);

  return (
    <div className="space-y-8">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <p className="text-sm text-[var(--muted)]">
          All monthly plans include a complimentary 25-minute trial before billing starts.
        </p>
        <div className="flex items-center gap-2">
          <label htmlFor="currency-select" className="text-xs font-semibold text-[var(--text)]">
            Currency:
          </label>
          <Select
            id="currency-select"
            value={currency}
            onChange={(e) => setCurrency(e.target.value as SupportedCurrency)}
            className="w-36 h-10"
          >
            <option value="USD">USD ($)</option>
            <option value="GBP">GBP (£)</option>
            <option value="CAD">CAD (CA$)</option>
            <option value="AUD">AUD (A$)</option>
            <option value="AED">AED</option>
          </Select>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {plans.map((p) => (
          <PlanCard key={p.slug} plan={p} currency={currency} />
        ))}
      </div>

      <Card className="p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between bg-[var(--surface-alt)]/60">
        <div>
          <h3 className="text-lg font-bold text-[var(--primary-dark)]">
            Need a Custom Family or Intensive Hifz Plan?
          </h3>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Specify your number of children, weekly classes, subjects, and target budget—our admin team replies with a custom quote.
          </p>
        </div>
        <Button asChild variant="gold" size="md" className="shrink-0">
          <Link href="/signup?custom=1">Request Custom Plan</Link>
        </Button>
      </Card>

      <NoticeBox variant="info" title="Cancellation & Refund Policy">
        Reschedule or cancel individual classes with at least 6 hours notice at zero penalty. Cancel monthly subscriptions anytime before renewal; full unused months within 7 days of charge are eligible for a prorated refund.
      </NoticeBox>
    </div>
  );
}
