import Link from "next/link";
import { BookOpen, ShieldCheck } from "lucide-react";

export function MarketingFooter() {
  return (
    <footer className="border-t border-[var(--border)] bg-[var(--primary-dark)] text-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--primary)] text-white">
                <BookOpen className="h-5 w-5" />
              </span>
              <span className="text-lg font-extrabold">Qari Online</span>
            </div>
            <p className="text-sm text-white/80">
              Live one-to-one Quran classes with KYC-tested male and female teachers, synced Uthmani Mushaf, and built-in child safeguarding.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-[var(--gold-soft)]">
              <ShieldCheck className="h-4 w-4 text-[var(--gold)]" />
              COPPA & UK Children&apos;s Code Minded
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--gold)]">
              Programs
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-white/80">
              <li><Link href="/online-quran-classes" className="hover:text-white">Online Quran Classes</Link></li>
              <li><Link href="/quran-teacher-for-kids" className="hover:text-white">Quran Teacher for Kids</Link></li>
              <li><Link href="/online-tajweed-classes" className="hover:text-white">Online Tajweed Classes</Link></li>
              <li><Link href="/female-quran-teacher" className="hover:text-white">Female Quran Teachers</Link></li>
              <li><Link href="/quran-memorization-online" className="hover:text-white">Online Hifz Program</Link></li>
              <li><Link href="/learn-quran-online" className="hover:text-white">Learn Quran Online</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--gold)]">
              Regions & Currencies
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-white/80">
              <li><Link href="/us" className="hover:text-white">United States (USD $)</Link></li>
              <li><Link href="/uk" className="hover:text-white">United Kingdom (GBP £)</Link></li>
              <li><Link href="/ca" className="hover:text-white">Canada (CAD CA$)</Link></li>
              <li><Link href="/au" className="hover:text-white">Australia (AUD A$)</Link></li>
              <li><Link href="/teachers" className="hover:text-white">Verified Teachers</Link></li>
              <li><Link href="/pricing" className="hover:text-white">Plans & Custom Quotes</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--gold)]">
              Company & Policies
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-white/80">
              <li><Link href="/why-us" className="hover:text-white">Why Qari Online</Link></li>
              <li><Link href="/blog" className="hover:text-white">Blog & Guides</Link></li>
              <li><Link href="/faq" className="hover:text-white">FAQ</Link></li>
              <li><Link href="/contact" className="hover:text-white">Contact Support</Link></li>
              <li><Link href="/privacy" className="hover:text-white">Privacy Policy (Draft)</Link></li>
              <li><Link href="/terms" className="hover:text-white">Terms of Service (Draft)</Link></li>
              <li><Link href="/child-safeguarding" className="hover:text-white">Child-Safeguarding Policy (Draft)</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-white/15 pt-6 text-xs text-white/70 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} Qari Online. All rights reserved.</p>
          <p>Built with strict safeguarding: no off-platform chat, no default child class recordings.</p>
        </div>
      </div>
    </footer>
  );
}
