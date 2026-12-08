import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AppIndexPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  if (user.role === "SUPER_ADMIN") redirect("/app/admin");
  if (user.role === "TEACHER") {
    if (isSupabaseConfigured()) {
      const admin = getSupabaseAdmin();
      const { data: teacher } = await admin
        .from("teachers")
        .select("status")
        .eq("user_id", user.id)
        .maybeSingle();
      if (teacher && teacher.status !== "ACTIVE") {
        redirect("/app/teacher/onboarding");
      }
    }
    redirect("/app/teacher");
  }
  redirect("/app/student");
}
