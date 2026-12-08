import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Noto_Sans_Arabic } from "next/font/google";
import "./globals.css";
import { CookieConsentBanner } from "@/components/marketing/cookie-consent";
import { LazyHelpBot } from "@/components/help-bot/lazy-help-bot";
import { SITE_URL } from "@/lib/seo";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-jakarta",
});

const notoArabic = Noto_Sans_Arabic({
  subsets: ["arabic"],
  display: "swap",
  variable: "--font-arabic",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Qari Online | Live 1-on-1 Online Quran Classes",
    template: "%s",
  },
  description:
    "Live 1-on-1 online Quran classes with KYC-tested male and female teachers, interactive Tajweed Mushaf, and built-in child safeguarding.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Qari Online",
  },
};

export const viewport: Viewport = {
  themeColor: "#176B50",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${notoArabic.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-[var(--bg)] text-[var(--text)] antialiased">
        {children}
        <CookieConsentBanner />
        <LazyHelpBot />
      </body>
    </html>
  );
}
