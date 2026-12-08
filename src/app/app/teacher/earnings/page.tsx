import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";
import { Card, StatTile } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function TeacherEarningsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  let hourlyRate = 1500;
  let completedCount = 0;
  let totalEarnedCents = 0;
  let payouts: { id: string; amount_cents: number; currency: string; status: string; period_start: string; period_end: string; paid_at: string | null }[] = [];

  if (isSupabaseConfigured()) {
    const admin = getSupabaseAdmin();
    const { data: teacher } = await admin
      .from("teachers")
      .select("id, hourly_rate_usd_cents")
      .eq("user_id", user.id)
      .maybeSingle();

    if (teacher) {
      hourlyRate = teacher.hourly_rate_usd_cents;
      const [bookRes, payRes] = await Promise.all([
        admin
          .from("class_bookings")
          .select("duration_minutes")
          .eq("teacher_id", teacher.id)
          .eq("status", "COMPLETED"),
        admin
          .from("payouts")
          .select("id, amount_cents, currency, status, period_start, period_end, paid_at")
          .eq("teacher_id", teacher.id)
          .order("created_at", { ascending: false })
          .limit(20),
      ]);

      const completed = bookRes.data || [];
      completedCount = completed.length;
      totalEarnedCents = completed.reduce(
        (s, b) => s + Math.round((hourlyRate * (b.duration_minutes || 30)) / 60),
        0
      );
      payouts = payRes.data || [];
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-[var(--primary-dark)]">
        Earnings &amp; Payouts
      </h1>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatTile label="Hourly Rate" value={`$${(hourlyRate / 100).toFixed(2)}/hr`} tone="gold" />
        <StatTile label="Completed Classes" value={completedCount} tone="green" />
        <StatTile label="Cumulative Earnings" value={`$${(totalEarnedCents / 100).toFixed(2)}`} />
      </div>

      <Card className="p-6 space-y-4">
        <h2 className="text-lg font-bold">Payout History</h2>
        {payouts.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">
            No payouts processed yet. Super Admins release monthly payouts to teachers.
          </p>
        ) : (
          <div className="space-y-2.5">
            {payouts.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between rounded-xl border border-[var(--border)] p-3 text-sm"
              >
                <span>
                  {new Date(p.period_start).toLocaleDateString()} –{" "}
                  {new Date(p.period_end).toLocaleDateString()}
                </span>
                <span className="font-bold">
                  ${(p.amount_cents / 100).toFixed(2)} {p.currency}
                </span>
                <Badge variant={p.status === "PAID" ? "green" : "gold"}>{p.status}</Badge>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
