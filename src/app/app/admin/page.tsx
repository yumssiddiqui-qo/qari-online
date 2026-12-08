import { redirect } from "next/navigation";
import Link from "next/link";
import { DollarSign, Users, Calendar, ShieldAlert, TrendingUp, AlertCircle } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";
import { Card, StatTile } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "SUPER_ADMIN") redirect("/app");

  let mrrCents = 0;
  let activeStudents = 0;
  let classesThisWeek = 0;
  let pendingKyc = 0;
  let trialToPaidPct = 0;
  let churnPct = 0;
  let openTickets = 0;
  let pendingCustomPlans = 0;

  if (isSupabaseConfigured()) {
    const admin = getSupabaseAdmin();
    await admin.rpc("refresh_admin_kpis").then(() => null, () => null);

    const [kpiRes, totalTrialsRes, paidSubsRes, cancelledSubsRes] = await Promise.all([
      admin.from("admin_kpi_summary").select("*").maybeSingle(),
      admin.from("students").select("*", { count: "exact", head: true }).eq("trial_used", true),
      admin.from("subscriptions").select("*", { count: "exact", head: true }).eq("status", "ACTIVE"),
      admin.from("subscriptions").select("*", { count: "exact", head: true }).eq("status", "CANCELLED"),
    ]);

    if (kpiRes.data) {
      mrrCents = Number(kpiRes.data.mrr_usd_cents || 0);
      activeStudents = Number(kpiRes.data.active_students_30d || 0);
      classesThisWeek = Number(kpiRes.data.classes_this_week || 0);
      pendingKyc = Number(kpiRes.data.pending_kyc_count || 0);
      openTickets = Number(kpiRes.data.open_support_tickets || 0);
      pendingCustomPlans = Number(kpiRes.data.pending_custom_plans || 0);
    }

    const trials = totalTrialsRes.count || 0;
    const paid = paidSubsRes.count || 0;
    const cancelled = cancelledSubsRes.count || 0;
    trialToPaidPct = trials > 0 ? Math.min(100, Math.round((paid / trials) * 100)) : 0;
    churnPct = paid + cancelled > 0 ? Math.round((cancelled / (paid + cancelled)) * 100) : 0;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Badge variant="gold">Super Admin Control Center</Badge>
          <h1 className="mt-2 text-2xl font-extrabold text-[var(--primary-dark)]">
            Platform Overview &amp; KPIs
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm" variant="primary">
            <Link href="/app/admin/kyc">Review KYC Queue ({pendingKyc})</Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link href="/app/admin/support">Support &amp; Chats ({openTickets})</Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatTile
          label="Monthly Recurring Revenue"
          value={`$${(mrrCents / 100).toFixed(2)}`}
          icon={<DollarSign className="h-5 w-5" />}
          tone="green"
        />
        <StatTile
          label="Active Students (30d)"
          value={activeStudents}
          icon={<Users className="h-5 w-5" />}
        />
        <StatTile
          label="Classes This Week"
          value={classesThisWeek}
          icon={<Calendar className="h-5 w-5" />}
          tone="gold"
        />
        <StatTile
          label="Trial-to-Paid Conversion"
          value={`${trialToPaidPct}%`}
          icon={<TrendingUp className="h-5 w-5" />}
          tone="green"
        />
        <StatTile
          label="Subscription Churn"
          value={`${churnPct}%`}
          icon={<AlertCircle className="h-5 w-5" />}
        />
        <StatTile
          label="Pending Teacher KYC"
          value={pendingKyc}
          hint={`${pendingCustomPlans} custom plan requests • ${openTickets} open tickets`}
          icon={<ShieldAlert className="h-5 w-5" />}
          tone="orange"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[
          { href: "/app/admin/kyc", title: "Teacher KYC Queue", desc: "Play recitation audio, inspect MCQ scores & private certificates." },
          { href: "/app/admin/users", title: "Users & Bookings", desc: "Suspend users, start read-only impersonation, inspect class bookings." },
          { href: "/app/admin/plans", title: "Plans & Custom Quotes", desc: "Edit USD/GBP/CAD/AUD/AED prices and activate custom family quotes." },
          { href: "/app/admin/finance", title: "Payments, Refunds & Payouts", desc: "Issue Stripe/adapter refunds and release teacher payouts." },
          { href: "/app/admin/support", title: "Support, Chats & Disputes", desc: "Read Help Bot transcripts, handle handoffs, resolve disputes & contact messages." },
          { href: "/app/admin/content", title: "CMS, Broadcasts & Audit Log", desc: "Update FAQ items, broadcast alerts, and inspect every admin audit log entry." },
        ].map((tile) => (
          <Card key={tile.href} className="p-5 flex flex-col justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[var(--primary-dark)]">{tile.title}</h2>
              <p className="mt-1 text-xs text-[var(--muted)]">{tile.desc}</p>
            </div>
            <Button asChild size="sm" variant="outline" className="self-start">
              <Link href={tile.href}>Open Module →</Link>
            </Button>
          </Card>
        ))}
      </div>
    </div>
  );
}
