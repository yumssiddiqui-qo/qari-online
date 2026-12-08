import Link from "next/link";
import { ShieldCheck, Award, BookOpen, Clock, Globe2, Lock } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { JsonLd } from "@/components/seo/json-ld";
import { buildPageMetadata, breadcrumbJsonLd } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Why Qari Online | KYC-Tested Teachers & Child Safeguarding",
  description:
    "Discover why families choose Qari Online: timed teacher KYC recitation exams, synced Tajweed Mushaf, multi-child parent controls, and strict child safeguarding.",
  path: "/why-us",
});

export default function WhyUsPage() {
  const pillars = [
    {
      icon: <Award className="h-6 w-6 text-[var(--primary)]" />,
      title: "Rigorous 8-Minute Teacher KYC Exam",
      body: "Teachers don't just upload a PDF. They pass a randomized Makharij & Tajweed assessment and submit live recorded Quran recitations reviewed by senior Qaris.",
    },
    {
      icon: <Lock className="h-6 w-6 text-[var(--primary)]" />,
      title: "Child Safeguarding Architecture",
      body: "Zero off-platform messaging, no exposure of child contact details to teachers, and no default class recordings—built with COPPA and UK Children's Code principles.",
    },
    {
      icon: <BookOpen className="h-6 w-6 text-[var(--primary)]" />,
      title: "Synchronized Tajweed Uthmani Mushaf",
      body: "Inside the LiveKit classroom, your teacher guides your eyes with live ayah and word highlighting, color-coded Tajweed rules, and saved lesson checkpoints.",
    },
    {
      icon: <Clock className="h-6 w-6 text-[var(--primary)]" />,
      title: "Timezone-Smart Scheduling",
      body: "Every booking is stored in UTC and rendered cleanly in your local timezone across the US, UK, Canada, Australia, and UAE.",
    },
    {
      icon: <Globe2 className="h-6 w-6 text-[var(--primary)]" />,
      title: "Offline-First PWA & Tajweed Course",
      body: "Install Qari Online on iOS, Android, or desktop. Study the Quran text and Tajweed rules offline even while traveling.",
    },
    {
      icon: <ShieldCheck className="h-6 w-6 text-[var(--primary)]" />,
      title: "Transparent Multi-Currency Pricing",
      body: "Clear monthly plans ($15, $30, $45) displayed in USD, GBP, CAD, AUD, and AED—plus custom quotes for larger families.",
    },
  ];

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Why Us", path: "/why-us" },
        ])}
      />
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="max-w-3xl space-y-4">
          <Badge variant="gold">The Qari Online Difference</Badge>
          <h1 className="text-4xl font-extrabold text-[var(--primary-dark)]">
            Built for Authentic Quran Mastery &amp; Family Peace of Mind
          </h1>
          <p className="text-lg text-[var(--muted)]">
            Most online academies rely on generic video calls and unverified tutors. Qari Online pairs classical Quran scholarship with purpose-built classroom technology.
          </p>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {pillars.map((p) => (
            <Card key={p.title} className="p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--primary-soft)]">
                {p.icon}
              </div>
              <h2 className="mt-4 text-lg font-bold text-[var(--text)]">{p.title}</h2>
              <p className="mt-2 text-sm text-[var(--muted)]">{p.body}</p>
            </Card>
          ))}
        </div>

        <div className="mt-12 rounded-[16px] bg-[var(--primary-dark)] p-8 text-white flex flex-col sm:flex-row items-center justify-between gap-6">
          <div>
            <h2 className="text-2xl font-bold">Experience the classroom yourself</h2>
            <p className="mt-1 text-sm text-white/80">
              Book a free 25-minute trial lesson with any verified teacher.
            </p>
          </div>
          <Button asChild variant="gold" size="lg">
            <Link href="/signup">Book Free Trial</Link>
          </Button>
        </div>
      </section>
    </>
  );
}
