"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, NoticeBox } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type PaymentRow = {
  id: string;
  amount_cents: number;
  currency: string;
  status: string;
  provider: string;
  provider_payment_id: string | null;
  created_at: string;
  students: { users: { full_name: string; email: string } | null } | null;
};

type PayoutRow = {
  id: string;
  amount_cents: number;
  currency: string;
  status: string;
  reference_note: string | null;
  paid_at: string | null;
  created_at: string;
  teachers: { slug: string; users: { full_name: string } | null } | null;
};

type TeacherOption = {
  id: string;
  slug: string;
  users: { full_name: string; email: string } | null;
};

export function AdminFinanceClient({
  payments,
  payouts,
  teachers,
}: {
  payments: PaymentRow[];
  payouts: PayoutRow[];
  teachers: TeacherOption[];
}) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [teacherId, setTeacherId] = useState(teachers[0]?.id || "");
  const [payoutAmount, setPayoutAmount] = useState("50");
  const [payoutNote, setPayoutNote] = useState("Monthly payout");

  async function runAction(action: string, payload: Record<string, unknown>, key: string) {
    setBusy(key);
    setMsg("");
    setErr("");
    try {
      const res = await fetch("/api/admin/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...payload }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Action failed");
        return;
      }
      setMsg(
        action === "REFUND_PAYMENT"
          ? "Payment refunded."
          : `Payout created for $${Number(payload.amountCents || 0) / 100}.`
      );
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="gold">Finance</Badge>
        <h1 className="mt-2 text-2xl font-extrabold text-[var(--primary-dark)]">
          Payments, Refunds &amp; Payouts
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Issue refunds and release teacher payouts. Stripe adapter falls back to demo mode when keys are missing.
        </p>
      </div>

      {msg && <NoticeBox variant="success">{msg}</NoticeBox>}
      {err && <NoticeBox variant="danger">{err}</NoticeBox>}

      <Card className="p-5 space-y-4">
        <h2 className="text-base font-bold text-[var(--primary-dark)]">Create Teacher Payout</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold">Teacher</label>
            <select
              className="flex h-11 w-full rounded-[16px] border border-[var(--border)] bg-[var(--surface)] px-4 text-sm"
              value={teacherId}
              onChange={(e) => setTeacherId(e.target.value)}
            >
              {teachers.length === 0 && <option value="">No active teachers</option>}
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.users?.full_name || t.slug} ({t.slug})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Amount (USD)</label>
            <Input
              type="number"
              min={1}
              step="0.01"
              value={payoutAmount}
              onChange={(e) => setPayoutAmount(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Note</label>
            <Input value={payoutNote} onChange={(e) => setPayoutNote(e.target.value)} />
          </div>
        </div>
        <Button
          variant="primary"
          size="sm"
          disabled={!teacherId || busy === "payout"}
          onClick={() =>
            runAction(
              "CREATE_PAYOUT",
              {
                teacherId,
                amountCents: Math.round(Number(payoutAmount || 0) * 100),
                note: payoutNote,
              },
              "payout"
            )
          }
        >
          {busy === "payout" ? "Creating…" : "Mark Payout as Paid"}
        </Button>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5 space-y-3">
          <h2 className="text-base font-bold text-[var(--primary-dark)]">
            Recent Payments ({payments.length})
          </h2>
          {payments.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">No payments yet.</p>
          ) : (
            payments.map((p) => (
              <div
                key={p.id}
                className="rounded-xl border border-[var(--border)] p-3 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold">
                      {p.students?.users?.full_name || "Student"} · $
                      {(p.amount_cents / 100).toFixed(2)} {p.currency}
                    </p>
                    <p className="text-xs text-[var(--muted)]">
                      {p.students?.users?.email || "—"} · {p.provider} ·{" "}
                      {new Date(p.created_at).toLocaleString()}
                    </p>
                  </div>
                  <Badge
                    variant={
                      p.status === "SUCCEEDED"
                        ? "green"
                        : p.status === "REFUNDED"
                          ? "gray"
                          : "orange"
                    }
                  >
                    {p.status}
                  </Badge>
                </div>
                {p.status === "SUCCEEDED" && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy === p.id}
                    onClick={() =>
                      runAction(
                        "REFUND_PAYMENT",
                        { paymentId: p.id, reason: "Admin refund" },
                        p.id
                      )
                    }
                  >
                    {busy === p.id ? "Refunding…" : "Refund"}
                  </Button>
                )}
              </div>
            ))
          )}
        </Card>

        <Card className="p-5 space-y-3">
          <h2 className="text-base font-bold text-[var(--primary-dark)]">
            Teacher Payouts ({payouts.length})
          </h2>
          {payouts.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">No payouts yet.</p>
          ) : (
            payouts.map((p) => (
              <div
                key={p.id}
                className="rounded-xl border border-[var(--border)] p-3 flex flex-wrap items-center justify-between gap-2"
              >
                <div>
                  <p className="text-sm font-bold">
                    {p.teachers?.users?.full_name || p.teachers?.slug || "Teacher"} · $
                    {(p.amount_cents / 100).toFixed(2)}
                  </p>
                  <p className="text-xs text-[var(--muted)]">
                    {p.reference_note || "—"} ·{" "}
                    {p.paid_at
                      ? new Date(p.paid_at).toLocaleString()
                      : new Date(p.created_at).toLocaleString()}
                  </p>
                </div>
                <Badge variant={p.status === "PAID" ? "green" : "orange"}>{p.status}</Badge>
              </div>
            ))
          )}
        </Card>
      </div>
    </div>
  );
}
