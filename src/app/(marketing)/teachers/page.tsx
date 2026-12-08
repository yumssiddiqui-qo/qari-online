import { Badge } from "@/components/ui/badge";
import { TeachersDirectoryClient } from "@/components/marketing/teachers-directory";
import { JsonLd } from "@/components/seo/json-ld";
import { buildPageMetadata, breadcrumbJsonLd } from "@/lib/seo";
import { getVerifiedTeachers } from "@/data/teachers-fallback";

export const revalidate = 300;

export const metadata = buildPageMetadata({
  title: "Verified Online Quran Teachers (Male & Female) | Qari Online",
  description:
    "Browse KYC-tested, Ijazah-certified male and female Quran teachers. Filter by gender, language, and specialty for 1-on-1 online classes.",
  path: "/teachers",
});

export default async function TeachersPage() {
  const teachers = await getVerifiedTeachers(50);

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Teachers", path: "/teachers" },
        ])}
      />
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="max-w-3xl space-y-3 mb-8">
          <Badge variant="gold">100% KYC-Verified Directory</Badge>
          <h1 className="text-4xl font-extrabold text-[var(--primary-dark)]">
            Verified Quran Teachers &amp; Ustadhas
          </h1>
          <p className="text-base text-[var(--muted)]">
            Only instructors with ACTIVE KYC status appear here. Every teacher has passed our timed Tajweed/Makharij test and live recitation review.
          </p>
        </div>

        <TeachersDirectoryClient teachers={teachers} />
      </section>
    </>
  );
}
