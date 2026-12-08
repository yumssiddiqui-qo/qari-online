"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Shield } from "lucide-react";
import { Button } from "@/components/ui/button";

const CONSENT_KEY = "qari_cookie_consent_v1";

export interface CookieConsentState {
  essential: true;
  analytics: boolean;
  decidedAt: string;
}

export function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(CONSENT_KEY);
      if (!raw) {
        setVisible(true);
      } else {
        const parsed = JSON.parse(raw) as CookieConsentState;
        setAnalyticsEnabled(Boolean(parsed.analytics));
      }
    } catch {
      setVisible(true);
    }
  }, []);

  function saveConsent(allowAnalytics: boolean) {
    const state: CookieConsentState = {
      essential: true,
      analytics: allowAnalytics,
      decidedAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem(CONSENT_KEY, JSON.stringify(state));
    } catch {
      // ignore storage errors
    }
    setAnalyticsEnabled(allowAnalytics);
    setVisible(false);
  }

  return (
    <>
      {/* Analytics only initializes after explicit consent */}
      {analyticsEnabled && process.env.NEXT_PUBLIC_ANALYTICS_ID ? (
        <div
          data-analytics-active="true"
          data-analytics-id={process.env.NEXT_PUBLIC_ANALYTICS_ID}
          className="hidden"
        />
      ) : null}

      {visible && (
        <div
          role="dialog"
          aria-label="Cookie preferences"
          className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-xl rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-qari sm:left-6 sm:right-auto"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary-dark)]">
              <Shield className="h-5 w-5" />
            </div>
            <div className="space-y-2 text-xs text-[var(--text)]">
              <p className="text-sm font-bold">Your Privacy & Cookie Choices (GDPR / UK)</p>
              <p className="text-[var(--muted)]">
                We use essential httpOnly cookies for secure sign-in and session protection. Optional analytics cookies stay disabled unless you accept them. Read our{" "}
                <Link href="/privacy" className="font-semibold text-[var(--primary)] underline">
                  Privacy Policy
                </Link>
                .
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Button size="sm" variant="primary" onClick={() => saveConsent(true)}>
                  Accept All
                </Button>
                <Button size="sm" variant="outline" onClick={() => saveConsent(false)}>
                  Essential Only
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
