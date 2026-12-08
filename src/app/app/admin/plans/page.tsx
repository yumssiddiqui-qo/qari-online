import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";
import { AdminPlansClient } from "@/components/admin/admin-plans-client";

export const dynamic = "force-dynamic";

export default async function AdminPlansPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "SUPER_ADMIN") redirect("/app");

  let plans: {
    id: string;
    name: string;
    monthly_price_usd_cents: number;
    classes_per_month: number;
    class_duration_minutes: number;
    country_prices: Record<string, number>;
  }[] = [];
  let customRequests: {
    id: string;
    contact_name: string;
    contact_email: string;
    children_count: number;
    classes_per_week: number;
    subjects: string[];
    monthly_budget_usd: number | null;
    status: string;
    notes: string | null;
  }[] = [];

  if (isSupabaseConfigured()) {
    const admin = getSupabaseAdmin();
    const [pRes, cRes] = await Promise.all([
      admin
        .from("plans")
        .select("id, name, monthly_price_usd_cents, classes_per_month, class_duration_minutes, country_prices")
        .eq("is_custom", false)
        .order("sort_order"),
      admin
        .from("custom_plan_requests")
        .select("id, contact_name, contact_email, children_count, classes_per_week, subjects, monthly_budget_usd, status, notes")
        .order("created_at", { ascending: false })
        .limit(20),
    ]);
    plans = pRes.data || [];
    customRequests = cRes.data || [];
  }

  return <AdminPlansClient plans={plans} customRequests={customRequests} />;
}
