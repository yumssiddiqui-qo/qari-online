import type { Metadata } from "next";
import type { FaqItem } from "@/data/faq";

export const SITE_URL =
  process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || "https://qarionline.com";

export function buildPageMetadata({
  title,
  description,
  path = "/",
  includeHreflang = true,
}: {
  title: string;
  description: string;
  path?: string;
  includeHreflang?: boolean;
}): Metadata {
  const canonical = `${SITE_URL}${path === "/" ? "" : path}`;

  return {
    title,
    description,
    alternates: {
      canonical,
      ...(includeHreflang
        ? {
            languages: {
              "en-US": `${SITE_URL}/us`,
              "en-GB": `${SITE_URL}/uk`,
              "en-CA": `${SITE_URL}/ca`,
              "en-AU": `${SITE_URL}/au`,
              "x-default": SITE_URL,
            },
          }
        : {}),
    },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: "Qari Online",
      type: "website",
      locale: "en_US",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Qari Online",
    url: SITE_URL,
    logo: `${SITE_URL}/icons/icon-512.png`,
    description:
      "Live one-to-one online Quran classes with KYC-verified male and female Qaris, interactive Uthmani Mushaf, and child safeguarding.",
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      email: "support@qarionline.com",
    },
  };
}

export function webSiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Qari Online",
    url: SITE_URL,
    potentialAction: {
      "@type": "SearchAction",
      target: `${SITE_URL}/teachers?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
}

export function faqJsonLd(items: FaqItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

export function courseJsonLd(name: string, description: string, urlPath: string) {
  return {
    "@context": "https://schema.org",
    "@type": "Course",
    name,
    description,
    provider: {
      "@type": "Organization",
      name: "Qari Online",
      sameAs: SITE_URL,
    },
    url: `${SITE_URL}${urlPath}`,
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: `${SITE_URL}${item.path}`,
    })),
  };
}

export function aggregateRatingJsonLd(ratingValue: number, reviewCount: number) {
  if (reviewCount <= 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    name: "Qari Online",
    url: SITE_URL,
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: ratingValue.toFixed(2),
      bestRating: "5",
      worstRating: "1",
      ratingCount: reviewCount,
    },
  };
}
