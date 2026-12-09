import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";
import { AdminContentClient } from "@/components/admin/admin-content-client";

export const dynamic = "force-dynamic";

export default async function AdminContentPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "SUPER_ADMIN") redirect("/app");

  let faqs: {
    id: string;
    slug: string;
    category: string;
    question: string;
    answer: string;
    is_published: boolean;
    updated_at: string;
  }[] = [];
  let audits: {
    id: string;
    action: string;
    target_table: string;
    target_id: string | null;
    details: Record<string, unknown> | null;
    created_at: string;
    users: { full_name: string; email: string } | null;
  }[] = [];

  if (isSupabaseConfigured()) {
    const admin = getSupabaseAdmin();
    const [faqRes, auditRes] = await Promise.all([
      admin
        .from("cms_faq_items")
        .select("id, slug, category, question, answer, is_published, updated_at")
        .order("updated_at", { ascending: false })
        .limit(50),
      admin
        .from("audit_log")
        .select(
          "id, action, target_table, target_id, details, created_at, users:actor_user_id(full_name, email)"
        )
        .order("created_at", { ascending: false })
        .limit(60),
    ]);

    faqs = faqRes.data || [];
    audits = (auditRes.data || []).map((a) => ({
      ...a,
      users: Array.isArray(a.users) ? a.users[0] || null : a.users || null,
    })) as typeof audits;
  }

  return <AdminContentClient faqs={faqs} audits={audits} />;
}
