import { notFound, redirect } from "next/navigation";
import { ShieldCheck, Star, Globe } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";
import { FALLBACK_TEACHERS } from "@/data/teachers-fallback";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BookClassWidget } from "@/components/student/book-class-widget";

export const dynamic = "force-dynamic";

export default async function StudentTeacherProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { slug } = await params;

  let teacher = FALLBACK_TEACHERS.find((t) => t.slug === slug) || null;
  let bio = "Ijazah-certified teacher dedicated to structured 1-on-1 Tajweed and Hifz.";
  let reviews: { id: string; rating: number; comment: string | null; created_at: string }[] = [];
  let trialAvailable = true;
  let classesRemaining = 0;
  let childrenProfiles: { id: string; display_name: string }[] = [];

  if (isSupabaseConfigured()) {
    const admin = getSupabaseAdmin();
    const { data: row } = await admin
      .from("teachers")
      .select(
        "id, slug, gender, headline, bio, languages, specialties, qualifications, hourly_rate_usd_cents, years_experience, rating_avg, rating_count, users!teachers_user_id_fkey(full_name)"
      )
      .eq("slug", slug)
      .eq("status", "ACTIVE")
      .maybeSingle();

    if (row) {
      const u = Array.isArray(row.users) ? row.users[0] : row.users;
      teacher = {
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
        ratingAvg: Number(row.rating_avg || 5),
        ratingCount: row.rating_count || 0,
      };
      bio = row.bio || bio;

      const { data: revRows } = await admin
        .from("reviews")
        .select("id, rating, comment, created_at")
        .eq("teacher_id", row.id)
        .eq("is_published", true)
        .order("created_at", { ascending: false })
        .limit(10);
      reviews = revRows || [];
    }

    const { data: stu } = await admin
      .from("students")
      .select("id, trial_used")
      .eq("user_id", user.id)
      .maybeSingle();

    if (stu) {
      trialAvailable = !stu.trial_used;
      const [subRes, childRes] = await Promise.all([
        admin
          .from("subscriptions")
          .select("classes_remaining")
          .eq("student_id", stu.id)
          .eq("status", "ACTIVE")
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
        admin
          .from("children")
          .select("id, display_name")
          .eq("student_id", stu.id),
      ]);
      classesRemaining = subRes.data?.classes_remaining || 0;
      childrenProfiles = childRes.data || [];
    }
  }

  if (!teacher) notFound();

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="lg:col-span-7 space-y-6">
        <Card className="p-6 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="gold">
              <ShieldCheck className="h-3.5 w-3.5" />
              KYC Verified Teacher
            </Badge>
            <Badge variant="green">
              {teacher.gender === "FEMALE" ? "Female Ustadha" : "Male Qari"}
            </Badge>
            <span className="ml-auto inline-flex items-center gap-1 text-sm font-bold text-[var(--primary-dark)]">
              <Star className="h-4 w-4 fill-[var(--gold)] text-[var(--gold)]" />
              {teacher.ratingAvg.toFixed(1)} ({teacher.ratingCount})
            </span>
          </div>

          <h1 className="text-3xl font-extrabold text-[var(--primary-dark)]">{teacher.fullName}</h1>
          <p className="text-base font-medium text-[var(--text)]">{teacher.headline}</p>
          <p className="text-sm text-[var(--muted)] leading-relaxed">{bio}</p>

          <div className="flex flex-wrap gap-2 pt-2">
            {teacher.specialties.map((s) => (
              <Badge key={s} variant="green">
                {s}
              </Badge>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs text-[var(--muted)] pt-2">
            <Globe className="h-4 w-4" />
            Languages: {teacher.languages.join(", ")} • {teacher.yearsExperience}+ years experience
          </div>

          {teacher.qualifications.length > 0 && (
            <div className="rounded-xl bg-[var(--surface-alt)] p-4 text-xs">
              <p className="font-bold text-[var(--primary-dark)]">Verified Qualifications</p>
              <ul className="mt-1 list-disc pl-4 space-y-1 text-[var(--muted)]">
                {teacher.qualifications.map((q) => (
                  <li key={q}>{q}</li>
                ))}
              </ul>
            </div>
          )}
        </Card>

        <Card className="p-6 space-y-3">
          <h2 className="text-lg font-bold text-[var(--primary-dark)]">Student Reviews</h2>
          {reviews.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">
              Verified student reviews will appear here after completed classes.
            </p>
          ) : (
            <div className="space-y-3">
              {reviews.map((r) => (
                <div key={r.id} className="rounded-xl border border-[var(--border)] p-3 text-sm">
                  <div className="font-bold text-[var(--gold-dark)]">{"★".repeat(r.rating)}</div>
                  {r.comment && <p className="mt-1 text-[var(--text)]">{r.comment}</p>}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="lg:col-span-5">
        <BookClassWidget
          teacherId={teacher.id}
          teacherName={teacher.fullName}
          timezone={user.timezone}
          trialAvailable={trialAvailable}
          classesRemaining={classesRemaining}
          childrenProfiles={childrenProfiles}
        />
      </div>
    </div>
  );
}
