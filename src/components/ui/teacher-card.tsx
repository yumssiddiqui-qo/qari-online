import Link from "next/link";
import { ShieldCheck, Star, Globe, Sparkles } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatMoneyCents, type SupportedCurrency } from "@/lib/utils";

export interface TeacherCardData {
  id: string;
  slug: string;
  fullName: string;
  gender: "MALE" | "FEMALE";
  headline: string;
  languages: string[];
  specialties: string[];
  qualifications: string[];
  hourlyRateUsdCents: number;
  yearsExperience: number;
  ratingAvg: number;
  ratingCount: number;
  coverImageUrl?: string | null;
}

export function TeacherCard({
  teacher,
  currency = "USD",
  ctaHref,
  ctaLabel = "Book Free Trial",
}: {
  teacher: TeacherCardData;
  currency?: SupportedCurrency;
  ctaHref?: string;
  ctaLabel?: string;
}) {
  const profileUrl = ctaHref || `/app/student/teachers/${teacher.slug}`;
  return (
    <Card className="overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5">
      <div>
        <div className="relative h-36 w-full bg-gradient-to-br from-[var(--primary-dark)] via-[var(--primary)] to-[var(--primary-light)] p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <Badge variant="gold" className="bg-white/95 text-[var(--primary-dark)]">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--primary)]" />
              KYC Verified
            </Badge>
            <Badge variant={teacher.gender === "FEMALE" ? "green" : "gray"} className="bg-white/90">
              {teacher.gender === "FEMALE" ? "Female Teacher" : "Male Teacher"}
            </Badge>
          </div>
          <div className="flex items-end justify-between text-white">
            <div>
              <h3 className="text-lg font-bold leading-snug">{teacher.fullName}</h3>
              <p className="text-xs text-white/85">{teacher.yearsExperience}+ yrs experience</p>
            </div>
            <div className="flex items-center gap-1 rounded-full bg-black/25 px-2.5 py-1 text-xs font-semibold">
              <Star className="h-3.5 w-3.5 fill-[var(--gold)] text-[var(--gold)]" />
              <span>{teacher.ratingAvg.toFixed(1)}</span>
              <span className="text-white/75">({teacher.ratingCount})</span>
            </div>
          </div>
        </div>

        <div className="p-5 space-y-3">
          <p className="text-sm font-medium text-[var(--text)] line-clamp-2">{teacher.headline}</p>

          <div className="flex flex-wrap gap-1.5">
            {teacher.specialties.slice(0, 3).map((spec) => (
              <Badge key={spec} variant="green">
                {spec}
              </Badge>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
            <Globe className="h-3.5 w-3.5 shrink-0" />
            <span>{teacher.languages.join(", ")}</span>
          </div>

          {teacher.qualifications.length > 0 && (
            <div className="flex items-center gap-2 text-xs text-[var(--gold-dark)] font-medium">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{teacher.qualifications[0]}</span>
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-[var(--border)] bg-[var(--surface-alt)]/50 px-5 py-3.5 flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-wide text-[var(--muted)]">From</p>
          <p className="text-base font-bold text-[var(--primary-dark)]">
            {formatMoneyCents(teacher.hourlyRateUsdCents, currency)}
            <span className="text-xs font-normal text-[var(--muted)]">/hr eq.</span>
          </p>
        </div>
        <Button asChild size="sm" variant="primary">
          <Link href={profileUrl}>{ctaLabel}</Link>
        </Button>
      </div>
    </Card>
  );
}
