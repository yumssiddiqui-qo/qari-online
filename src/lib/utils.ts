import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export type SupportedCurrency = "USD" | "GBP" | "CAD" | "AUD" | "AED";

const CURRENCY_CONFIG: Record<SupportedCurrency, { symbol: string; locale: string; rateFromUsd: number }> = {
  USD: { symbol: "$", locale: "en-US", rateFromUsd: 1 },
  GBP: { symbol: "£", locale: "en-GB", rateFromUsd: 0.8 },
  CAD: { symbol: "CA$", locale: "en-CA", rateFromUsd: 1.36 },
  AUD: { symbol: "A$", locale: "en-AU", rateFromUsd: 1.53 },
  AED: { symbol: "AED ", locale: "en-AE", rateFromUsd: 3.67 },
};

export function formatMoneyCents(
  usdCents: number,
  currency: SupportedCurrency = "USD",
  explicitCountryPrices?: Record<string, number> | null
): string {
  const cents =
    explicitCountryPrices && typeof explicitCountryPrices[currency] === "number"
      ? explicitCountryPrices[currency]
      : Math.round(usdCents * CURRENCY_CONFIG[currency].rateFromUsd);

  const amount = cents / 100;
  try {
    return new Intl.NumberFormat(CURRENCY_CONFIG[currency].locale, {
      style: "currency",
      currency,
      minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${CURRENCY_CONFIG[currency].symbol}${amount.toFixed(amount % 1 === 0 ? 0 : 2)}`;
  }
}

export function formatDateTimeInTz(isoUtc: string | Date, timezone = "UTC"): string {
  const date = typeof isoUtc === "string" ? new Date(isoUtc) : isoUtc;
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(date);
  } catch {
    return date.toUTCString();
  }
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
