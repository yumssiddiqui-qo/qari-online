import { Badge } from "@/components/ui/badge";
import { NoticeBox, Card } from "@/components/ui/card";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Privacy Policy (Draft) | Qari Online",
  description:
    "Draft privacy policy covering GDPR, UK Children's Code, COPPA parental consent, custom auth cookies, and data deletion/export.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8 space-y-6">
      <Badge variant="orange">Draft — Pending Legal Counsel Review</Badge>
      <h1 className="text-3xl font-extrabold text-[var(--primary-dark)]">Privacy Policy</h1>
      <NoticeBox variant="warning" title="Lawyer Review Notice">
        This policy is a structured draft aligned with GDPR, the UK Age Appropriate Design Code (Children&apos;s Code), and COPPA principles. Have qualified legal counsel review and finalize before commercial launch.
      </NoticeBox>
      <Card className="p-6 space-y-4 text-sm text-[var(--text)]">
        <h2 className="text-lg font-bold">1. Data Minimization &amp; Children&apos;s Privacy</h2>
        <p className="text-[var(--muted)]">
          Parents or legal guardians create accounts and manage child profiles. Verifiable parental consent is captured during child signup. Teachers never receive access to a child&apos;s email, phone number, or home address.
        </p>
        <h2 className="text-lg font-bold">2. Cookies &amp; Analytics</h2>
        <p className="text-[var(--muted)]">
          Essential httpOnly, Secure, SameSite cookies are used solely for authentication and CSRF protection. Optional analytics remains disabled until explicit cookie consent is granted.
        </p>
        <h2 className="text-lg font-bold">3. Live Classrooms &amp; No Default Recording</h2>
        <p className="text-[var(--muted)]">
          LiveKit video classrooms are not recorded by default. Access tokens are short-lived and issued strictly to the booked teacher and student.
        </p>
        <h2 className="text-lg font-bold">4. Data Export &amp; Deletion Rights</h2>
        <p className="text-[var(--muted)]">
          Authenticated users can export their account data in JSON format or request full account deletion directly from Settings under GDPR and COPPA rights.
        </p>
      </Card>
    </section>
  );
}
