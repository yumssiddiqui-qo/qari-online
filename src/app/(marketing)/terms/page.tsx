import { Badge } from "@/components/ui/badge";
import { NoticeBox, Card } from "@/components/ui/card";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Terms of Service (Draft) | Qari Online",
  description:
    "Draft Terms of Service for Qari Online covering trial classes, monthly subscriptions, cancellations, refunds, and teacher conduct.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8 space-y-6">
      <Badge variant="orange">Draft — Pending Legal Counsel Review</Badge>
      <h1 className="text-3xl font-extrabold text-[var(--primary-dark)]">Terms of Service</h1>
      <NoticeBox variant="warning" title="Lawyer Review Notice">
        This document is a draft template prepared for legal review prior to production operation.
      </NoticeBox>
      <Card className="p-6 space-y-4 text-sm text-[var(--text)]">
        <h2 className="text-lg font-bold">1. Accounts &amp; Roles</h2>
        <p className="text-[var(--muted)]">
          Public registration is limited to Students/Parents and Teachers. Teachers remain in PENDING_KYC status until passing our timed KYC test, document verification, and admin approval.
        </p>
        <h2 className="text-lg font-bold">2. Bookings, Cancellations &amp; Refunds</h2>
        <p className="text-[var(--muted)]">
          Classes may be cancelled or rescheduled at least 6 hours prior to start time. Subscriptions renew monthly and can be cancelled anytime before renewal; eligible unused periods within 7 days may receive a prorated refund.
        </p>
        <h2 className="text-lg font-bold">3. Platform Conduct</h2>
        <p className="text-[var(--muted)]">
          All communication between teachers and students/children must remain inside the Qari Online platform. Off-platform solicitation or sharing private contact details is strictly prohibited.
        </p>
      </Card>
    </section>
  );
}
