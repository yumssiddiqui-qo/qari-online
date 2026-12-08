"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, NoticeBox } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export function AdminPlansClient({
  plans,
  customRequests,
}: {
  plans: {
    id: string;
    name: string;
    monthly_price_usd_cents: number;
    classes_per_month: number;
    class_duration_minutes: number;
    country_prices: Record<string, number>;
  }[];
  customRequests: {
    id: string;
    contact_name: string;
    contact_email: string;
    children_count: number;
    classes_per_week: number;
    subjects: string[];
    monthly_budget_usd: number | null;
    status: string;
    notes: string | null;
  }[];
}) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [planEdits, setPlanEdits] = useState<
    Record<string, { usd: number; gbp: number; cad: number; aud: number; aed: number; classes: number; dur: number }>
  >(() =>
    Object.fromEntries(
      plans.map((p) => [
        p.id,
        {
          usd: p.monthly_price_usd_cents,
          gbp: p.country_prices?.GBP ?? p.monthly_price_usd_cents,
          cad: p.country_prices?.CAD ?? p.monthly_price_usd_cents,
          aud: p.country_prices?.AUD ?? p.monthly_price_usd_cents,
          aed: p.country_prices?.AED ?? p.monthly_price_usd_cents,
          classes: p.classes_per_month,
          dur: p.class_duration_minutes,
        },
      ])
    )
  );

  const [quoteUsd, setQuoteUsd] = useState<Record<string, number>>({});
  const [quoteNotes, setQuoteNotes] = useState<Record<string, string>>({});

  async function savePlan(planId: string) {
    const e = planEdits[planId];
    const res = await fetch("/api/admin/actions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "UPDATE_PLAN",
        planId,
        monthlyPriceUsdCents: e.usd,
        classesPerMonth: e.classes,
        classDurationMinutes: e.dur,
        countryPrices: {
          USD: e.usd,
          GBP: e.gbp,
          CAD: e.cad,
          AUD: e.aud,
          AED: e.aed,
        },
      }),
    });
    if (res.ok) {
      setMsg("Plan pricing & currency table updated.");
      router.refresh();
    }
  }

  async function sendQuote(reqId: string, classesPerWeek: number, activateNow: boolean) {
    const usdCents = Math.round((quoteUsd[reqId] || 60) * 100);
    const res = await fetch("/api/admin/actions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "QUOTE_CUSTOM_PLAN",
        requestId: reqId,
        quoteUsdCents: usdCents,
        quoteNotes: quoteNotes[reqId] || "Custom family schedule quote",
        classesPerMonth: classesPerWeek * 4,
        activateNow,
      }),
    });
    if (res.ok) {
      setMsg("Custom quote saved & student notified.");
      router.refresh();
    }
  }

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-extrabold text-[var(--primary-dark)]">
        Plans, Regional Pricing &amp; Custom Plan Requests
      </h1>

      {msg && <NoticeBox variant="success">{msg}</NoticeBox>}

      <div className="grid gap-5 lg:grid-cols-3">
        {plans.map((p) => {
          const e = planEdits[p.id];
          return (
            <Card key={p.id} className="p-5 space-y-3 text-xs">
              <h2 className="text-base font-bold text-[var(--primary-dark)]">{p.name}</h2>
              <div className="grid grid-cols-2 gap-2">
                <label>
                  USD (cents)
                  <Input
                    type="number"
                    value={e.usd}
                    onChange={(ev) =>
                      setPlanEdits({ ...planEdits, [p.id]: { ...e, usd: Number(ev.target.value) } })
                    }
                    className="h-8 mt-1"
                  />
                </label>
                <label>
                  GBP (pence)
                  <Input
                    type="number"
                    value={e.gbp}
                    onChange={(ev) =>
                      setPlanEdits({ ...planEdits, [p.id]: { ...e, gbp: Number(ev.target.value) } })
                    }
                    className="h-8 mt-1"
                  />
                </label>
                <label>
                  CAD (cents)
                  <Input
                    type="number"
                    value={e.cad}
                    onChange={(ev) =>
                      setPlanEdits({ ...planEdits, [p.id]: { ...e, cad: Number(ev.target.value) } })
                    }
                    className="h-8 mt-1"
                  />
                </label>
                <label>
                  AUD (cents)
                  <Input
                    type="number"
                    value={e.aud}
                    onChange={(ev) =>
                      setPlanEdits({ ...planEdits, [p.id]: { ...e, aud: Number(ev.target.value) } })
                    }
                    className="h-8 mt-1"
                  />
                </label>
                <label>
                  AED (fils)
                  <Input
                    type="number"
                    value={e.aed}
                    onChange={(ev) =>
                      setPlanEdits({ ...planEdits, [p.id]: { ...e, aed: Number(ev.target.value) } })
                    }
                    className="h-8 mt-1"
                  />
                </label>
                <label>
                  Classes/Mo
                  <Input
                    type="number"
                    value={e.classes}
                    onChange={(ev) =>
                      setPlanEdits({ ...planEdits, [p.id]: { ...e, classes: Number(ev.target.value) } })
                    }
                    className="h-8 mt-1"
                  />
                </label>
              </div>
              <Button size="sm" variant="primary" onClick={() => savePlan(p.id)}>
                Save Plan
              </Button>
            </Card>
          );
        })}
      </div>

      <Card className="p-6 space-y-4">
        <h2 className="text-lg font-bold">Custom Plan Requests</h2>
        {customRequests.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">No custom plan requests yet.</p>
        ) : (
          customRequests.map((cr) => (
            <div key={cr.id} className="rounded-xl border border-[var(--border)] p-4 space-y-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold">
                  {cr.contact_name} ({cr.contact_email})
                </span>
                <Badge variant={cr.status === "PENDING" ? "orange" : "green"}>{cr.status}</Badge>
              </div>
              <p className="text-xs text-[var(--muted)]">
                {cr.children_count} child(ren) • {cr.classes_per_week} classes/wk • Subjects:{" "}
                {cr.subjects.join(", ")} • Budget: ${cr.monthly_budget_usd || "N/A"}
              </p>
              {cr.notes && <p className="text-xs">{cr.notes}</p>}
              <div className="flex flex-wrap gap-2 items-center">
                <Input
                  type="number"
                  placeholder="Quote USD"
                  value={quoteUsd[cr.id] || ""}
                  onChange={(e) => setQuoteUsd({ ...quoteUsd, [cr.id]: Number(e.target.value) })}
                  className="w-28 h-9 text-xs"
                />
                <Input
                  placeholder="Quote message..."
                  value={quoteNotes[cr.id] || ""}
                  onChange={(e) => setQuoteNotes({ ...quoteNotes, [cr.id]: e.target.value })}
                  className="flex-1 h-9 text-xs"
                />
                <Button size="sm" variant="outline" onClick={() => sendQuote(cr.id, cr.classes_per_week, false)}>
                  Send Quote
                </Button>
                <Button size="sm" variant="primary" onClick={() => sendQuote(cr.id, cr.classes_per_week, true)}>
                  Quote &amp; Activate
                </Button>
              </div>
            </div>
          ))
        )}
      </Card>
    </div>
  );
}
