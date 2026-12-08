import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ContactForm } from "@/components/marketing/contact-form";
import { JsonLd } from "@/components/seo/json-ld";
import { buildPageMetadata, breadcrumbJsonLd } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Contact Us | Qari Online Support",
  description:
    "Contact Qari Online for help with trial bookings, female teachers, family plans, or teacher onboarding.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Contact", path: "/contact" },
        ])}
      />
      <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="space-y-3 mb-8">
          <Badge variant="green">We&apos;re Here to Help</Badge>
          <h1 className="text-4xl font-extrabold text-[var(--primary-dark)]">Contact Qari Online</h1>
          <p className="text-base text-[var(--muted)]">
            Every message goes straight to our support queue and alerts our administrative team.
          </p>
        </div>

        <Card className="p-6 sm:p-8">
          <ContactForm />
        </Card>
      </section>
    </>
  );
}
