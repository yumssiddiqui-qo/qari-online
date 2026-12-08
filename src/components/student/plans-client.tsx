"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, CreditCard } from "lucide-react";
import { Card, NoticeBox } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import type { PlanCardData } from "@/components/ui/plan-card";
import { formatMoneyCents, type SupportedCurrency, cn } from "@/lib/utils";

export function StudentPlansClient({
  plans,
  initialCurrency,
  timezone,
  activeSubscription,
  customRequests,
}: {
  plans: PlanCardData[];
  initialCurrency: SupportedCurrency;
  timezone: string;
  activeSubscription: { planName: string; classesRemaining: number; periodEnd: string } | null;
  customRequests: { id: string; status: string; classes_per_week: number; admin_quote_usd_cents: number | null; admin_quote_notes: string | null }[];
}) {
  const router = useRouter();
  const [currency, setCurrency] = useState<SupportedCurrency>(initialCurrency);
  const [busySlug, setBusySlug] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  // Custom plan form
  const [childrenCount, setChildrenCount] = useState(2);
  const [classesPerWeek, setClassesPerWeek] = useState(4);
  const [subjectsText, setSubjectsText] = useState("Nazra, Tajweed");
  const [budget, setBudget] = useState(60);
  const [notes, setNotes] = useState("");

  async function checkoutPlan(slug: string) {
    setBusySlug(slug);
    setErr("");
    setMsg("");
    try {
      const res = await fetch("/api/payments/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planSlug: slug, currency }),
      });
      const data = (await res.json()) as {
        error?: string;
        mode?: "stripe" | "demo";
        checkoutUrl?: string;
      };
      if (!res.ok) {
        setErr(data.error || "Checkout failed.");
        setBusySlug(null);
        return;
      }
      if (data.mode === "stripe" && data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
        return;
      }
      setMsg("Subscription activated! Your class credits are now available.");
      setBusySlug(null);
      router.refresh();
    } catch {
      setErr("Network error during checkout.");
      setBusySlug(null);
    }
  }

  async function submitCustomPlan(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setMsg("");
    const res = await fetch("/api/student/custom-plan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        childrenCount,
        classesPerWeek,
        subjects: subjectsText.split(",").map((s) => s.trim()).filter(Boolean),
        monthlyBudgetUsd: budget,
        timezone,
        notes,
      }),
    });
    if (!res.ok) {
      setErr("Could not submit custom plan request.");
      return;
    }
    setMsg("Custom plan request submitted! Super Admin has been alerted and will send a quote.");
    setNotes("");
    router.refresh();
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--primary-dark)]">
            Plans, Checkout &amp; Custom Quotes
          </h1>
          <p className="text-sm text-[var(--muted)]">
            Prices displayed in your chosen currency. Powered by Stripe with pluggable billing adapter.
          </p>
        </div>
        <Select
          value={currency}
          onChange={(e) => setCurrency(e.target.value as SupportedCurrency)}
          className="w-36 h-10"
          aria-label="Select currency"
        >
          <option value="USD">USD ($)</option>
          <option value="GBP">GBP (£)</option>
          <option value="CAD">CAD (CA$)</option>
          <option value="AUD">AUD (A$)</option>
          <option value="AED">AED</option>
        </Select>
      </div>

      {activeSubscription && (
        <NoticeBox variant="success" title={`Active Plan: ${activeSubscription.planName}`}>
          Classes remaining this cycle: <strong>{activeSubscription.classesRemaining}</strong> • Renews{" "}
          {new Date(activeSubscription.periodEnd).toLocaleDateString()}
        </NoticeBox>
      )}

      {msg && <NoticeBox variant="success">{msg}</NoticeBox>}
      {err && <NoticeBox variant="danger">{err}</NoticeBox>}

      <div className="grid gap-6 lg:grid-cols-3">
        {plans.map((p) => (
          <Card
            key={p.slug}
            className={cn(
              "p-6 flex flex-col justify-between",
              p.isFeatured ? "border-2 border-[var(--primary)]" : ""
            )}
          >
            <div>
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold">{p.name}</h2>
                {p.isFeatured && <Badge variant="green">Most Popular</Badge>}
              </div>
              <p className="mt-2 text-sm text-[var(--muted)]">{p.description}</p>
              <p className="mt-4 text-3xl font-extrabold text-[var(--primary-dark)]">
                {formatMoneyCents(p.monthlyPriceUsdCents, currency, p.countryPrices)}
                <span className="text-sm font-normal text-[var(--muted)]"> / mo</span>
              </p>
              <p className="mt-1 text-xs font-semibold text-[var(--primary)]">
                {p.classesPerMonth} classes • {p.classDurationMinutes} min each
              </p>
              <ul className="mt-5 space-y-2 text-sm">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 text-[var(--primary)] shrink-0" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
            <Button
              variant={p.isFeatured ? "primary" : "outline"}
              className="mt-6 w-full"
              size="lg"
              onClick={() => checkoutPlan(p.slug)}
              disabled={busySlug === p.slug}
            >
              <CreditCard className="h-4 w-4" />
              {busySlug === p.slug ? "Processing..." : `Subscribe to ${p.name}`}
            </Button>
          </Card>
        ))}
      </div>

      <NoticeBox variant="info" title="Checkout Cancellation & Refund Rules">
        Cancel any individual booking at least 6 hours in advance to restore your credit. Monthly subscriptions can be cancelled before renewal; full unused months within 7 days are eligible for refund.
      </NoticeBox>

      <Card className="p-6 space-y-4">
        <h2 className="text-lg font-bold text-[var(--primary-dark)]">
          Request a Custom Family or Intensive Plan
        </h2>
        <form onSubmit={submitCustomPlan} className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold">Children Count</label>
            <Input
              type="number"
              min={1}
              max={20}
              value={childrenCount}
              onChange={(e) => setChildrenCount(Number(e.target.value))}
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Classes Per Week</label>
            <Input
              type="number"
              min={1}
              max={21}
              value={classesPerWeek}
              onChange={(e) => setClassesPerWeek(Number(e.target.value))}
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Subjects</label>
            <Input
              value={subjectsText}
              onChange={(e) => setSubjectsText(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Monthly Budget (USD)</label>
            <Input
              type="number"
              min={10}
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold">Notes &amp; Preferred Times</label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Preferred teacher gender, days, or sibling sharing..."
            />
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" variant="gold">
              Submit Custom Plan Request
            </Button>
          </div>
        </form>

        {customRequests.length > 0 && (
          <div className="border-t border-[var(--border)] pt-4 space-y-2">
            <p className="text-xs font-bold uppercase text-[var(--muted)]">Your Custom Requests</p>
            {customRequests.map((cr) => (
              <div key={cr.id} className="flex flex-wrap items-center justify-between rounded-xl bg-[var(--surface-alt)] p-3 text-xs">
                <span>{cr.classes_per_week} classes/week</span>
                <Badge variant={cr.status === "QUOTED" ? "green" : "gold"}>{cr.status}</Badge>
                {cr.admin_quote_usd_cents && (
                  <span className="font-bold">
                    Quote: ${(cr.admin_quote_usd_cents / 100).toFixed(2)}/mo — {cr.admin_quote_notes}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
