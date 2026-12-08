import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getActivePlans } from "@/data/plans";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";
import { StudentPlansClient } from "@/components/student/plans-client";

export const dynamic = "force-dynamic";

export default async function StudentPlansPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const plans = await getActivePlans();
  let activeSubscription: { planName: string; classesRemaining: number; periodEnd: string } | null = null;
  let customRequests: { id: string; status: string; classes_per_week: number; admin_quote_usd_cents: number | null; admin_quote_notes: string | null }[] = [];

  if (isSupabaseConfigured()) {
    const admin = getSupabaseAdmin();
    const { data: stu } = await admin
      .from("students")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (stu) {
      const [subRes, crRes] = await Promise.all([
        admin
          .from("subscriptions")
          .select("classes_remaining, current_period_end, plans(name)")
          .eq("student_id", stu.id)
          .eq("status", "ACTIVE")
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
        admin
          .from("custom_plan_requests")
          .select("id, status, classes_per_week, admin_quote_usd_cents, admin_quote_notes")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(5),
      ]);

      if (subRes.data) {
        const pObj = Array.isArray(subRes.data.plans) ? subRes.data.plans[0] : subRes.data.plans;
        activeSubscription = {
          planName: (pObj as { name?: string } | null)?.name || "Active",
          classesRemaining: subRes.data.classes_remaining,
          periodEnd: subRes.data.current_period_end,
        };
      }
      customRequests = crRes.data || [];
    }
  }

  return (
    <StudentPlansClient
      plans={plans}
      initialCurrency={user.preferredCurrency}
      timezone={user.timezone}
      activeSubscription={activeSubscription}
      customRequests={customRequests}
    />
  );
}
