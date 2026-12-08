import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";
import { FALLBACK_TEACHERS } from "@/data/teachers-fallback";
import {
  TeacherDiscoveryClient,
  type TeacherFilterable,
} from "@/components/student/teacher-discovery-client";

export const dynamic = "force-dynamic";

export default async function StudentTeachersPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  let teachers: TeacherFilterable[] = FALLBACK_TEACHERS.map((t) => ({
    ...t,
    availableDays: [1, 2, 3, 4, 5, 6],
  }));

  if (isSupabaseConfigured()) {
    const admin = getSupabaseAdmin();
    const { data } = await admin
      .from("teachers")
      .select(
        "id, slug, gender, headline, languages, specialties, qualifications, hourly_rate_usd_cents, years_experience, rating_avg, rating_count, users!teachers_user_id_fkey(full_name), availability(day_of_week, is_active)"
      )
      .eq("status", "ACTIVE")
      .order("rating_avg", { ascending: false });

    if (data && data.length > 0) {
      teachers = data.map((row) => {
        const u = Array.isArray(row.users) ? row.users[0] : row.users;
        const avails = Array.isArray(row.availability) ? row.availability : [];
        return {
          id: row.id,
          slug: row.slug,
          fullName: (u as { full_name?: string } | null)?.full_name || "Verified Qari",
          gender: row.gender,
          headline: row.headline,
          languages: row.languages || [],
          specialties: row.specialties || [],
          qualifications: row.qualifications || [],
          hourlyRateUsdCents: row.hourly_rate_usd_cents,
          yearsExperience: row.years_experience,
          ratingAvg: Number(row.rating_avg || 5.0),
          ratingCount: row.rating_count || 0,
          availableDays: avails
            .filter((a: { is_active: boolean }) => a.is_active)
            .map((a: { day_of_week: number }) => a.day_of_week),
        };
      });
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[var(--primary-dark)]">
          Discover KYC-Verified Quran Teachers
        </h1>
        <p className="text-sm text-[var(--muted)]">
          Filter by gender, language, specialty, rating, price, and weekly availability.
        </p>
      </div>

      <TeacherDiscoveryClient teachers={teachers} currency={user.preferredCurrency} />
    </div>
  );
}
