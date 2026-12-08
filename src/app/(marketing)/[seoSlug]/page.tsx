import { notFound } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PlanCard } from "@/components/ui/plan-card";
import { TeacherCard } from "@/components/ui/teacher-card";
import { JsonLd } from "@/components/seo/json-ld";
import { SEO_LANDING_PAGES } from "@/data/seo-pages";
import { getActivePlans } from "@/data/plans";
import { getVerifiedTeachers } from "@/data/teachers-fallback";
import { buildPageMetadata, breadcrumbJsonLd, courseJsonLd } from "@/lib/seo";

export const revalidate = 300;

export function generateStaticParams() {
  return Object.keys(SEO_LANDING_PAGES).map((seoSlug) => ({ seoSlug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ seoSlug: string }>;
}) {
  const { seoSlug } = await params;
  const page = SEO_LANDING_PAGES[seoSlug];
  if (!page) return {};
  return buildPageMetadata({
    title: page.title,
    description: page.metaDescription,
    path: `/${page.slug}`,
  });
}

export default async function SeoLandingPage({
  params,
}: {
  params: Promise<{ seoSlug: string }>;
}) {
  const { seoSlug } = await params;
  const page = SEO_LANDING_PAGES[seoSlug];
  if (!page) notFound();

  const [plans, teachers] = await Promise.all([
    getActivePlans(),
    getVerifiedTeachers(3),
  ]);

  const filteredTeachers =
    seoSlug === "female-quran-teacher"
      ? teachers.filter((t) => t.gender === "FEMALE").concat(teachers.filter((t) => t.gender !== "FEMALE")).slice(0, 3)
      : teachers;

  return (
    <>
      <JsonLd
        data={courseJsonLd(page.h1, page.metaDescription, `/${page.slug}`)}
      />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: page.eyebrow, path: `/${page.slug}` },
        ])}
      />

      <section className="border-b border-[var(--border)] bg-gradient-to-b from-[var(--bg)] to-[var(--surface-alt)]/50 py-14">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 space-y-5">
          <Badge variant="gold">{page.eyebrow}</Badge>
          <h1 className="text-3xl font-extrabold text-[var(--primary-dark)] sm:text-5xl">
            {page.h1}
          </h1>
          <p className="max-w-3xl text-base text-[var(--muted)] sm:text-lg">
            {page.intro}
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Button asChild variant="primary" size="lg">
              <Link href="/signup">
                {page.ctaText}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/teachers">Browse Teachers</Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 md:grid-cols-3">
            {page.highlights.map((h) => (
              <Card key={h.title} className="p-6">
                <h2 className="text-lg font-bold text-[var(--primary-dark)]">{h.title}</h2>
                <p className="mt-2 text-sm text-[var(--muted)]">{h.detail}</p>
              </Card>
            ))}
          </div>

          <div className="mt-10 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-6">
            <h2 className="text-lg font-bold text-[var(--text)]">Curriculum Focus</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {page.curriculumFocus.map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-2 rounded-xl bg-[var(--surface-alt)] px-4 py-3 text-sm font-medium text-[var(--text)]"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--primary)]" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-[var(--border)] bg-[var(--surface-alt)]/40 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-extrabold text-[var(--primary-dark)] mb-6">
            Plans in {page.currency}
          </h2>
          <div className="grid gap-6 lg:grid-cols-3">
            {plans.map((p) => (
              <PlanCard key={p.slug} plan={p} currency={page.currency} />
            ))}
          </div>
        </div>
      </section>

      <section className="py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-extrabold text-[var(--primary-dark)] mb-6">
            Featured Verified Teachers
          </h2>
          <div className="grid gap-6 md:grid-cols-3">
            {filteredTeachers.map((t) => (
              <TeacherCard key={t.id} teacher={t} currency={page.currency} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
