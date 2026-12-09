import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";
import { AdminFinanceClient } from "@/components/admin/admin-finance-client";

export const dynamic = "force-dynamic";

export default async function AdminFinancePage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "SUPER_ADMIN") redirect("/app");

  let payments: {
    id: string;
    amount_cents: number;
    currency: string;
    status: string;
    provider: string;
    provider_payment_id: string | null;
    created_at: string;
    students: { users: { full_name: string; email: string } | null } | null;
  }[] = [];
  let payouts: {
    id: string;
    amount_cents: number;
    currency: string;
    status: string;
    reference_note: string | null;
    paid_at: string | null;
    created_at: string;
    teachers: { slug: string; users: { full_name: string } | null } | null;
  }[] = [];
  let teachers: {
    id: string;
    slug: string;
    users: { full_name: string; email: string } | null;
  }[] = [];

  if (isSupabaseConfigured()) {
    const admin = getSupabaseAdmin();
    const [payRes, poutRes, teachRes] = await Promise.all([
      admin
        .from("payments")
        .select(
          "id, amount_cents, currency, status, provider, provider_payment_id, created_at, students(users!students_user_id_fkey(full_name, email))"
        )
        .order("created_at", { ascending: false })
        .limit(40),
      admin
        .from("payouts")
        .select(
          "id, amount_cents, currency, status, reference_note, paid_at, created_at, teachers(slug, users!teachers_user_id_fkey(full_name))"
        )
        .order("created_at", { ascending: false })
        .limit(40),
      admin
        .from("teachers")
        .select("id, slug, users!teachers_user_id_fkey(full_name, email)")
        .eq("status", "ACTIVE")
        .order("slug")
        .limit(100),
    ]);

    const one = <T,>(v: T | T[] | null | undefined): T | null =>
      Array.isArray(v) ? v[0] || null : v || null;

    payments = (payRes.data || []).map((p) => {
      const student = one(p.students as never);
      return {
        ...p,
        students: student
          ? { users: one((student as { users: unknown }).users as never) as { full_name: string; email: string } | null }
          : null,
      };
    }) as typeof payments;

    payouts = (poutRes.data || []).map((p) => {
      const teacher = one(p.teachers as never);
      return {
        ...p,
        teachers: teacher
          ? {
              slug: (teacher as { slug: string }).slug,
              users: one((teacher as { users: unknown }).users as never) as { full_name: string } | null,
            }
          : null,
      };
    }) as typeof payouts;

    teachers = (teachRes.data || []).map((t) => ({
      id: t.id,
      slug: t.slug,
      users: one(t.users as never) as { full_name: string; email: string } | null,
    }));
  }

  return <AdminFinanceClient payments={payments} payouts={payouts} teachers={teachers} />;
}
