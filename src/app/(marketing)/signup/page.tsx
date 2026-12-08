import { Suspense } from "react";
import { Badge } from "@/components/ui/badge";
import { SignupForm } from "@/components/auth/signup-form";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Sign Up | Start Your Free Quran Trial or Teach | Qari Online",
  description:
    "Create a Qari Online student/parent account for a free 25-minute trial class, or register as a qualified Quran teacher.",
  path: "/signup",
});

export default function SignupPage() {
  return (
    <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="text-center space-y-2 mb-8">
        <Badge variant="gold">2-Minute Registration</Badge>
        <h1 className="text-3xl font-extrabold text-[var(--primary-dark)] sm:text-4xl">
          Join Qari Online
        </h1>
        <p className="text-sm text-[var(--muted)]">
          Students get a free 25-minute 1-on-1 assessment. Teachers proceed to KYC verification.
        </p>
      </div>
      <Suspense fallback={<div className="text-center text-sm text-[var(--muted)]">Loading form...</div>}>
        <SignupForm />
      </Suspense>
    </section>
  );
}
