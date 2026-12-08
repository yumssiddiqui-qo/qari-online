import { Badge } from "@/components/ui/badge";
import { NoticeBox, Card } from "@/components/ui/card";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Child-Safeguarding Policy (Draft) | Qari Online",
  description:
    "Qari Online's Child-Safeguarding Policy detailing teacher KYC vetting, zero off-platform contact, non-recording defaults, and reporting procedures.",
  path: "/child-safeguarding",
});

export default function ChildSafeguardingPage() {
  return (
    <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8 space-y-6">
      <Badge variant="orange">Draft — Pending Legal Counsel Review</Badge>
      <h1 className="text-3xl font-extrabold text-[var(--primary-dark)]">
        Child-Safeguarding Policy
      </h1>
      <NoticeBox variant="warning" title="Lawyer & Safeguarding Officer Review">
        Draft policy prepared in accordance with UK Children&apos;s Code, COPPA, and online tutoring safeguarding standards.
      </NoticeBox>
      <Card className="p-6 space-y-4 text-sm text-[var(--text)]">
        <h2 className="text-lg font-bold">1. Teacher Vetting &amp; KYC</h2>
        <p className="text-[var(--muted)]">
          Every teacher completes identity/credential document submission (stored in private Storage) and a timed Quran recitation &amp; Tajweed KYC assessment reviewed by a human Super Admin prior to activation.
        </p>
        <h2 className="text-lg font-bold">2. Technical Isolation &amp; Privacy</h2>
        <p className="text-[var(--muted)]">
          Teachers see only a child&apos;s first/display name, age, learning level, and Quran checkpoint. No personal contact details are shared, and no private messaging exists outside scheduled classes.
        </p>
        <h2 className="text-lg font-bold">3. Non-Recording Default</h2>
        <p className="text-[var(--muted)]">
          Classes are never recorded by default. LiveKit room tokens are restricted strictly to the booked student and booked teacher.
        </p>
        <h2 className="text-lg font-bold">4. Escalation &amp; Reporting</h2>
        <p className="text-[var(--muted)]">
          Parents can raise a dispute or safeguarding concern at any time from their dashboard or via Contact Support; Super Admins can immediately suspend accounts and audit all platform logs.
        </p>
      </Card>
    </section>
  );
}
