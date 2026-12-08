"use client";

import { useMemo, useState } from "react";
import { TeacherCard, type TeacherCardData } from "@/components/ui/teacher-card";
import { Input, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import type { SupportedCurrency } from "@/lib/utils";

export interface TeacherFilterable extends TeacherCardData {
  availableDays: number[];
}

export function TeacherDiscoveryClient({
  teachers,
  currency,
}: {
  teachers: TeacherFilterable[];
  currency: SupportedCurrency;
}) {
  const [query, setQuery] = useState("");
  const [gender, setGender] = useState("ALL");
  const [language, setLanguage] = useState("ALL");
  const [specialty, setSpecialty] = useState("ALL");
  const [maxPriceUsd, setMaxPriceUsd] = useState(50);
  const [minRating, setMinRating] = useState(0);
  const [dayFilter, setDayFilter] = useState("ALL");

  const filtered = useMemo(() => {
    return teachers.filter((t) => {
      if (gender !== "ALL" && t.gender !== gender) return false;
      if (language !== "ALL" && !t.languages.includes(language)) return false;
      if (specialty !== "ALL" && !t.specialties.includes(specialty)) return false;
      if (t.hourlyRateUsdCents / 100 > maxPriceUsd) return false;
      if (t.ratingAvg < minRating) return false;
      if (dayFilter !== "ALL" && !t.availableDays.includes(Number(dayFilter))) return false;
      if (query.trim()) {
        const hay = `${t.fullName} ${t.headline} ${t.qualifications.join(" ")}`.toLowerCase();
        if (!hay.includes(query.toLowerCase())) return false;
      }
      return true;
    });
  }, [teachers, query, gender, language, specialty, maxPriceUsd, minRating, dayFilter]);

  return (
    <div className="space-y-6">
      <div className="grid gap-3 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4 sm:grid-cols-2 lg:grid-cols-4">
        <Input
          placeholder="Search teacher or Ijazah..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <Select value={gender} onChange={(e) => setGender(e.target.value)}>
          <option value="ALL">Any Gender</option>
          <option value="FEMALE">Female (Ustadha)</option>
          <option value="MALE">Male (Qari / Ustadh)</option>
        </Select>
        <Select value={specialty} onChange={(e) => setSpecialty(e.target.value)}>
          <option value="ALL">All Specialties</option>
          <option value="Nazra">Nazra</option>
          <option value="Tajweed">Tajweed</option>
          <option value="Hifz">Hifz</option>
          <option value="Tafseer">Tafseer</option>
          <option value="Arabic">Arabic</option>
          <option value="Islamic Studies">Islamic Studies</option>
        </Select>
        <Select value={language} onChange={(e) => setLanguage(e.target.value)}>
          <option value="ALL">All Languages</option>
          <option value="English">English</option>
          <option value="Arabic">Arabic</option>
          <option value="Urdu">Urdu</option>
          <option value="French">French</option>
        </Select>
        <Select value={dayFilter} onChange={(e) => setDayFilter(e.target.value)}>
          <option value="ALL">Any Day Availability</option>
          <option value="0">Sunday</option>
          <option value="1">Monday</option>
          <option value="2">Tuesday</option>
          <option value="3">Wednesday</option>
          <option value="4">Thursday</option>
          <option value="5">Friday</option>
          <option value="6">Saturday</option>
        </Select>
        <Select value={String(minRating)} onChange={(e) => setMinRating(Number(e.target.value))}>
          <option value="0">Any Rating</option>
          <option value="4.5">4.5★ &amp; up</option>
          <option value="4.8">4.8★ &amp; up</option>
        </Select>
        <div className="flex items-center gap-2 rounded-[16px] border border-[var(--border)] px-3 py-2 text-xs">
          <span className="font-semibold">Max ${maxPriceUsd}/hr</span>
          <input
            type="range"
            min={10}
            max={50}
            step={5}
            value={maxPriceUsd}
            onChange={(e) => setMaxPriceUsd(Number(e.target.value))}
            className="flex-1"
            aria-label="Maximum hourly rate"
          />
        </div>
      </div>

      <Badge variant="green">{filtered.length} Verified Teachers Match</Badge>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((t) => (
          <TeacherCard
            key={t.id}
            teacher={t}
            currency={currency}
            ctaHref={`/app/student/teachers/${t.slug}`}
            ctaLabel="View Profile & Book"
          />
        ))}
      </div>
    </div>
  );
}
