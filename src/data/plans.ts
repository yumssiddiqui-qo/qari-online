import type { PlanCardData } from "@/components/ui/plan-card";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";

export const DEFAULT_PLANS: PlanCardData[] = [
  {
    slug: "starter",
    name: "Starter",
    description: "Ideal for beginners building a steady weekly Quran habit.",
    monthlyPriceUsdCents: 1500,
    countryPrices: { USD: 1500, GBP: 1200, CAD: 2000, AUD: 2300, AED: 5500 },
    classesPerMonth: 4,
    classDurationMinutes: 30,
    features: [
      "4 live 1-on-1 classes per month (30 min)",
      "KYC-tested verified Qari or female teacher",
      "Interactive Uthmani Mushaf with Tajweed colors",
      "Saved lesson checkpoints & progress reports",
    ],
    isFeatured: false,
  },
  {
    slug: "growth",
    name: "Growth",
    description: "Our most popular plan for consistent Tajweed, Nazra, or Hifz progress.",
    monthlyPriceUsdCents: 3000,
    countryPrices: { USD: 3000, GBP: 2400, CAD: 4100, AUD: 4600, AED: 11000 },
    classesPerMonth: 8,
    classDurationMinutes: 30,
    features: [
      "8 live 1-on-1 classes per month (30 min)",
      "Dedicated teacher + flexible rescheduling",
      "Weekly homework & audio feedback",
      "Parent multi-child dashboard access",
      "Priority support & offline Tajweed course",
    ],
    isFeatured: true,
  },
  {
    slug: "premium",
    name: "Premium",
    description: "Accelerated 45-minute sessions for Hifz, Ijazah track, and families.",
    monthlyPriceUsdCents: 4500,
    countryPrices: { USD: 4500, GBP: 3600, CAD: 6100, AUD: 6900, AED: 16500 },
    classesPerMonth: 12,
    classDurationMinutes: 45,
    features: [
      "12 live 1-on-1 classes per month (45 min)",
      "Senior Ijazah-certified scholars",
      "Custom Hifz revision tracker & monthly assessment",
      "Shareable across siblings in parent account",
      "24/7 priority human support",
    ],
    isFeatured: false,
  },
];

export async function getActivePlans(): Promise<PlanCardData[]> {
  if (!isSupabaseConfigured()) return DEFAULT_PLANS;
  try {
    const admin = getSupabaseAdmin();
    const { data, error } = await admin
      .from("plans")
      .select("id, slug, name, description, monthly_price_usd_cents, country_prices, classes_per_month, class_duration_minutes, features, is_featured")
      .eq("is_active", true)
      .eq("is_custom", false)
      .order("sort_order", { ascending: true });
    if (error || !data || data.length === 0) return DEFAULT_PLANS;
    return data.map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      description: p.description,
      monthlyPriceUsdCents: p.monthly_price_usd_cents,
      countryPrices: p.country_prices as Record<string, number>,
      classesPerMonth: p.classes_per_month,
      classDurationMinutes: p.class_duration_minutes,
      features: Array.isArray(p.features) ? (p.features as string[]) : [],
      isFeatured: Boolean(p.is_featured),
    }));
  } catch {
    return DEFAULT_PLANS;
  }
}
