import type { TeacherCardData } from "@/components/ui/teacher-card";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";

export const FALLBACK_TEACHERS: TeacherCardData[] = [
  {
    id: "00000000-0000-0000-0000-000000000101",
    slug: "ustadh-yusuf-al-mansoor",
    fullName: "Ustadh Yusuf Al-Mansoor",
    gender: "MALE",
    headline: "Al-Azhar Ijazah Holder in Hafs 'an Asim • 11 Years Teaching",
    languages: ["English", "Arabic"],
    specialties: ["Tajweed", "Hifz", "Nazra"],
    qualifications: ["Ijazah in Hafs 'an Asim", "Al-Azhar Tajweed Diploma"],
    hourlyRateUsdCents: 1500,
    yearsExperience: 11,
    ratingAvg: 4.9,
    ratingCount: 24,
  },
  {
    id: "00000000-0000-0000-0000-000000000102",
    slug: "ustadha-amina-siddiqui",
    fullName: "Ustadha Amina Siddiqui",
    gender: "FEMALE",
    headline: "Female Hafizah & Tajweed Specialist for Sisters & Kids",
    languages: ["English", "Urdu", "Arabic"],
    specialties: ["Tajweed", "Nazra", "Islamic Studies"],
    qualifications: ["Hafizah of the Quran", "Certified Tajweed Instructor"],
    hourlyRateUsdCents: 1500,
    yearsExperience: 8,
    ratingAvg: 5.0,
    ratingCount: 31,
  },
  {
    id: "00000000-0000-0000-0000-000000000103",
    slug: "qari-tariq-al-qudsi",
    fullName: "Qari Tariq Al-Qudsi",
    gender: "MALE",
    headline: "Ten Qira'at Scholar • Hifz & Tafseer Mentor",
    languages: ["English", "Arabic", "French"],
    specialties: ["Hifz", "Tafseer", "Arabic"],
    qualifications: ["Ijazah in Qira'at", "BA Islamic Studies"],
    hourlyRateUsdCents: 2000,
    yearsExperience: 14,
    ratingAvg: 4.9,
    ratingCount: 19,
  },
];

export async function getVerifiedTeachers(limit = 24): Promise<TeacherCardData[]> {
  if (!isSupabaseConfigured()) return FALLBACK_TEACHERS;
  try {
    const admin = getSupabaseAdmin();
    const { data, error } = await admin
      .from("teachers")
      .select(
        "id, slug, gender, headline, languages, specialties, qualifications, hourly_rate_usd_cents, years_experience, rating_avg, rating_count, cover_image_url, users!teachers_user_id_fkey(full_name)"
      )
      .eq("status", "ACTIVE")
      .order("rating_avg", { ascending: false })
      .limit(limit);

    if (error || !data || data.length === 0) return FALLBACK_TEACHERS;

    return data.map((row) => {
      const userObj = Array.isArray(row.users) ? row.users[0] : row.users;
      return {
        id: row.id,
        slug: row.slug,
        fullName: (userObj as { full_name?: string } | null)?.full_name || "Verified Qari",
        gender: row.gender,
        headline: row.headline,
        languages: row.languages || [],
        specialties: row.specialties || [],
        qualifications: row.qualifications || [],
        hourlyRateUsdCents: row.hourly_rate_usd_cents,
        yearsExperience: row.years_experience,
        ratingAvg: Number(row.rating_avg || 5.0),
        ratingCount: row.rating_count || 0,
        coverImageUrl: row.cover_image_url,
      };
    });
  } catch {
    return FALLBACK_TEACHERS;
  }
}
