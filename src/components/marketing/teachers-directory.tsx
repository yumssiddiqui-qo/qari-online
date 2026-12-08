"use client";

import { useMemo, useState } from "react";
import { TeacherCard, type TeacherCardData } from "@/components/ui/teacher-card";
import { Input, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export function TeachersDirectoryClient({
  teachers,
}: {
  teachers: TeacherCardData[];
}) {
  const [query, setQuery] = useState("");
  const [gender, setGender] = useState("ALL");
  const [specialty, setSpecialty] = useState("ALL");
  const [language, setLanguage] = useState("ALL");

  const filtered = useMemo(() => {
    return teachers.filter((t) => {
      if (gender !== "ALL" && t.gender !== gender) return false;
      if (specialty !== "ALL" && !t.specialties.includes(specialty)) return false;
      if (language !== "ALL" && !t.languages.includes(language)) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        const hay = `${t.fullName} ${t.headline} ${t.specialties.join(" ")} ${t.languages.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [teachers, query, gender, specialty, language]);

  return (
    <div className="space-y-6">
      <div className="grid gap-3 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4 sm:grid-cols-2 lg:grid-cols-4">
        <Input
          placeholder="Search name or qualification..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search teachers"
        />
        <Select value={gender} onChange={(e) => setGender(e.target.value)} aria-label="Filter by gender">
          <option value="ALL">All Teachers (Male &amp; Female)</option>
          <option value="FEMALE">Female Teachers Only</option>
          <option value="MALE">Male Teachers Only</option>
        </Select>
        <Select value={specialty} onChange={(e) => setSpecialty(e.target.value)} aria-label="Filter by specialty">
          <option value="ALL">All Specialties</option>
          <option value="Tajweed">Tajweed</option>
          <option value="Nazra">Nazra</option>
          <option value="Hifz">Hifz</option>
          <option value="Tafseer">Tafseer</option>
          <option value="Arabic">Arabic</option>
          <option value="Islamic Studies">Islamic Studies</option>
        </Select>
        <Select value={language} onChange={(e) => setLanguage(e.target.value)} aria-label="Filter by language">
          <option value="ALL">All Languages</option>
          <option value="English">English</option>
          <option value="Arabic">Arabic</option>
          <option value="Urdu">Urdu</option>
          <option value="French">French</option>
        </Select>
      </div>

      <div className="flex items-center justify-between">
        <Badge variant="green">{filtered.length} Verified Teachers Available</Badge>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-10 text-center text-sm text-[var(--muted)]">
          No verified teachers match your current filter. Try resetting filters to see all available Qaris.
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((t) => (
            <TeacherCard
              key={t.id}
              teacher={t}
              ctaHref={`/signup?teacher=${t.slug}`}
              ctaLabel="Book Free Trial"
            />
          ))}
        </div>
      )}
    </div>
  );
}
