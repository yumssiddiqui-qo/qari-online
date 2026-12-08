import Link from "next/link";
import { Check } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn, formatMoneyCents, type SupportedCurrency } from "@/lib/utils";

export interface PlanCardData {
  id?: string;
  slug: string;
  name: string;
  description: string;
  monthlyPriceUsdCents: number;
  countryPrices?: Record<string, number> | null;
  classesPerMonth: number;
  classDurationMinutes: number;
  features: string[];
  isFeatured?: boolean;
}

export function PlanCard({
  plan,
  currency = "USD",
  ctaHref,
  ctaLabel = "Start Free Trial",
}: {
  plan: PlanCardData;
  currency?: SupportedCurrency;
  ctaHref?: string;
  ctaLabel?: string;
}) {
  return (
    <Card
      className={cn(
        "p-6 flex flex-col justify-between relative transition-all",
        plan.isFeatured
          ? "border-2 border-[var(--primary)] bg-[var(--surface)] shadow-qari"
          : "border border-[var(--border)]"
      )}
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xl font-bold text-[var(--text)]">{plan.name}</h3>
          {plan.isFeatured && <Badge variant="green">Most Popular</Badge>}
        </div>
        <p className="mt-2 text-sm text-[var(--muted)]">{plan.description}</p>

        <div className="mt-5 flex items-baseline gap-1.5">
          <span className="text-4xl font-extrabold tracking-tight text-[var(--primary-dark)]">
            {formatMoneyCents(plan.monthlyPriceUsdCents, currency, plan.countryPrices)}
          </span>
          <span className="text-sm text-[var(--muted)]">/ month</span>
        </div>
        <p className="mt-1 text-xs font-semibold text-[var(--primary)]">
          {plan.classesPerMonth} classes/month • {plan.classDurationMinutes} min each
        </p>

        <ul className="mt-6 space-y-2.5">
          {plan.features.map((feat) => (
            <li key={feat} className="flex items-start gap-2.5 text-sm text-[var(--text)]">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--primary-soft)] text-[var(--primary-dark)]">
                <Check className="h-3.5 w-3.5" />
              </span>
              <span>{feat}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-7">
        <Button
          asChild
          variant={plan.isFeatured ? "primary" : "outline"}
          className="w-full"
          size="lg"
        >
          <Link href={ctaHref || `/signup?plan=${plan.slug}`}>{ctaLabel}</Link>
        </Button>
      </div>
    </Card>
  );
}
