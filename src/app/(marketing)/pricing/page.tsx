import { Badge } from "@/components/ui/badge";
import { PricingClient } from "@/components/marketing/pricing-client";
import { JsonLd } from "@/components/seo/json-ld";
import { buildPageMetadata, breadcrumbJsonLd } from "@/lib/seo";
import { getActivePlans } from "@/data/plans";

export const revalidate = 300;

export const metadata = buildPageMetadata({
  title: "Pricing & Plans | Starter $15, Growth $30, Premium $45 | Qari Online",
  description:
    "Affordable monthly 1-on-1 online Quran class plans in USD, GBP, CAD, AUD, and AED. Start with a free 25-minute trial class.",
  path: "/pricing",
});

export default async function PricingPage() {
  const plans = await getActivePlans();

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Pricing", path: "/pricing" },
        ])}
      />
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="max-w-3xl space-y-3 mb-10">
          <Badge variant="gold">Flexible Monthly Plans</Badge>
          <h1 className="text-4xl font-extrabold text-[var(--primary-dark)]">
            Simple, Transparent Quran Class Pricing
          </h1>
          <p className="text-base text-[var(--muted)]">
            Choose Starter, Growth, or Premium—or request a tailored multi-child schedule.
          </p>
        </div>

        <PricingClient plans={plans} />
      </section>
    </>
  );
}
