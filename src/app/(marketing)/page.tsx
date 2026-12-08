import Link from "next/link";
import {
  ShieldCheck,
  Award,
  Users,
  Video,
  BookOpenCheck,
  CalendarClock,
  CheckCircle2,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { TeacherCard } from "@/components/ui/teacher-card";
import { PlanCard } from "@/components/ui/plan-card";
import { JsonLd } from "@/components/seo/json-ld";
import {
  buildPageMetadata,
  organizationJsonLd,
  webSiteJsonLd,
  faqJsonLd,
  courseJsonLd,
  breadcrumbJsonLd,
} from "@/lib/seo";
import { getActivePlans } from "@/data/plans";
import { getVerifiedTeachers } from "@/data/teachers-fallback";
import { FAQ_ITEMS } from "@/data/faq";

export const revalidate = 300;

export const metadata = buildPageMetadata({
  title: "Qari Online | Live 1-on-1 Online Quran Classes with Verified Qaris",
  description:
    "Learn Nazra, Tajweed, Hifz, Tafseer & Arabic in live 1-on-1 online Quran classes with KYC-tested male & female teachers. Free 25-min trial, plans from $15/mo.",
  path: "/",
});

const COURSES = [
  {
    title: "Nazra (Quran Reading)",
    desc: "Build smooth, confident Arabic reading from Noorani Qaida through fluent Mushaf recitation.",
    badge: "Beginners & Kids",
  },
  {
    title: "Tajweed Mastery",
    desc: "Perfect Makharij, Ghunnah, Qalqalah, Noon/Meem Sakinah, and Madd with color-coded Mushaf guidance.",
    badge: "All Levels",
  },
  {
    title: "Hifz (Memorization)",
    desc: "Structured Sabaq, Sabqi, and Manzil milestones saved at every class checkpoint.",
    badge: "Youth & Adults",
  },
  {
    title: "Tafseer & Understanding",
    desc: "Explore Surah themes, vocabulary, and everyday reflection with qualified scholars.",
    badge: "Teens & Adults",
  },
  {
    title: "Quranic Arabic",
    desc: "Understand roots, grammar, and recurring Quranic phrases to connect deeply in Salah.",
    badge: "Intermediate",
  },
  {
    title: "Islamic Studies for Kids",
    desc: "Age-appropriate Seerah, daily Duas, Adab, and Salah essentials taught gently.",
    badge: "Ages 5–14",
  },
];

export default async function HomePage() {
  const [plans, teachers] = await Promise.all([
    getActivePlans(),
    getVerifiedTeachers(3),
  ]);
  const topFaqs = FAQ_ITEMS.slice(0, 5);

  return (
    <>
      <JsonLd data={organizationJsonLd()} />
      <JsonLd data={webSiteJsonLd()} />
      <JsonLd data={faqJsonLd(topFaqs)} />
      <JsonLd
        data={courseJsonLd(
          "Live 1-on-1 Online Quran & Tajweed Classes",
          "Personalized 1-on-1 Quran reading, Tajweed, and Hifz instruction with KYC-verified teachers.",
          "/online-quran-classes"
        )}
      />
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }])} />

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-[var(--border)] bg-gradient-to-b from-[var(--bg)] to-[var(--surface-alt)]/50 py-14 sm:py-20">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="space-y-6 lg:col-span-7">
            <Badge variant="gold">
              <Sparkles className="h-3.5 w-3.5" />
              Live 1-on-1 • KYC-Verified Qaris &amp; Female Ustadhas
            </Badge>
            <h1 className="text-4xl font-extrabold tracking-tight text-[var(--primary-dark)] sm:text-5xl lg:text-[3.25rem] lg:leading-[1.1]">
              Master the Quran in Live 1-on-1 Classes From Home
            </h1>
            <p className="max-w-2xl text-base text-[var(--muted)] sm:text-lg">
              Connect face-to-face with Ijazah-certified teachers inside an interactive Tajweed-colored Uthmani Mushaf classroom. Designed for adults, parents, and children with strict safeguarding.
            </p>
            <div className="flex flex-wrap items-center gap-3.5">
              <Button asChild size="lg" variant="primary">
                <Link href="/signup">
                  Book Your Free Trial Class
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/teachers">Browse Verified Teachers</Link>
              </Button>
            </div>
            <p className="text-xs text-[var(--muted)]">
              No credit card required for your 25-min trial • Plans from $15/month • Installable PWA
            </p>
          </div>

          <div className="lg:col-span-5">
            <Card className="overflow-hidden border-2 border-[var(--primary)]/20 bg-[var(--surface)] p-6">
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
                    Live Classroom Preview
                  </p>
                  <p className="text-sm font-bold text-[var(--text)]">
                    Synced Uthmani Mushaf + HD Video
                  </p>
                </div>
                <Badge variant="green">Tajweed Mode</Badge>
              </div>
              <div className="my-5 rounded-[16px] bg-[var(--bg)] p-5 text-center border border-[var(--border)]">
                <p className="font-quran text-2xl leading-loose text-[var(--primary-dark)] sm:text-3xl" lang="ar" dir="rtl">
                  بِسْمِ اللَّهِ <span className="tj-madd">الرَّحْمَٰنِ</span>{" "}
                  <span className="tj-ghunnah">الرَّحِيمِ</span> ۝ الْحَمْدُ لِلَّهِ رَبِّ{" "}
                  <span className="tj-madd">الْعَالَمِينَ</span>
                </p>
                <p className="mt-2 text-xs text-[var(--muted)]">
                  Teacher highlights each ayah live • Checkpoint saved automatically
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-xl bg-[var(--primary-soft)]/70 p-2.5 font-semibold text-[var(--primary-dark)]">
                  1:1 Focused
                </div>
                <div className="rounded-xl bg-[var(--gold-soft)] p-2.5 font-semibold text-[var(--gold-dark)]">
                  Offline Learn
                </div>
                <div className="rounded-xl bg-[var(--surface-alt)] p-2.5 font-semibold text-[var(--text)]">
                  No Recording
                </div>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* Trust Strip */}
      <section className="border-b border-[var(--border)] bg-[var(--surface)] py-6">
        <div className="mx-auto grid max-w-7xl gap-4 px-4 sm:grid-cols-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary-dark)]">
              <Award className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-[var(--text)]">KYC-Tested Teachers</p>
              <p className="text-xs text-[var(--muted)]">Timed Tajweed exam + live Qari audio review</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--gold-soft)] text-[var(--gold-dark)]">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-[var(--text)]">Dedicated Female Teachers</p>
              <p className="text-xs text-[var(--muted)]">Filter verified Ustadhas for sisters &amp; kids</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary-dark)]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-[var(--text)]">Child Safeguarding Built-In</p>
              <p className="text-xs text-[var(--muted)]">No off-platform chat, no default recording</p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works (3 steps) */}
      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="green">How It Works</Badge>
            <h2 className="mt-3 text-3xl font-extrabold text-[var(--primary-dark)]">
              Start Learning in 3 Simple Steps
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                step: "01",
                icon: <CalendarClock className="h-6 w-6 text-[var(--primary)]" />,
                title: "Choose Your Teacher & Free Trial",
                desc: "Filter verified male or female teachers by language, specialty, and timezone. Book a free 25-minute assessment.",
              },
              {
                step: "02",
                icon: <Video className="h-6 w-6 text-[var(--primary)]" />,
                title: "Join Live 1-on-1 Classroom",
                desc: "Click Join 5 minutes before class—no Zoom needed. Read together on our synchronized Tajweed Uthmani Mushaf.",
              },
              {
                step: "03",
                icon: <BookOpenCheck className="h-6 w-6 text-[var(--primary)]" />,
                title: "Save Checkpoints & Practice Offline",
                desc: "Your teacher marks your exact Surah & Ayah checkpoint, assigns homework, and you practice Tajweed offline anytime.",
              },
            ].map((item) => (
              <Card key={item.step} className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--primary-soft)]">
                    {item.icon}
                  </div>
                  <span className="text-2xl font-extrabold text-[var(--gold)]">{item.step}</span>
                </div>
                <h3 className="mt-4 text-lg font-bold text-[var(--text)]">{item.title}</h3>
                <p className="mt-2 text-sm text-[var(--muted)]">{item.desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Courses */}
      <section className="border-y border-[var(--border)] bg-[var(--surface-alt)]/50 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <Badge variant="gold">Structured Tracks</Badge>
              <h2 className="mt-2 text-3xl font-extrabold text-[var(--primary-dark)]">
                Courses for Every Age &amp; Goal
              </h2>
            </div>
            <Button asChild variant="outline">
              <Link href="/online-quran-classes">Explore Curriculum</Link>
            </Button>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {COURSES.map((course) => (
              <Card key={course.title} className="p-6">
                <Badge variant="green">{course.badge}</Badge>
                <h3 className="mt-3 text-lg font-bold text-[var(--text)]">{course.title}</h3>
                <p className="mt-2 text-sm text-[var(--muted)]">{course.desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Teacher Showcase */}
      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <Badge variant="green">KYC-Verified Faculty</Badge>
              <h2 className="mt-2 text-3xl font-extrabold text-[var(--primary-dark)]">
                Meet Our Verified Quran Teachers
              </h2>
            </div>
            <Button asChild variant="outline">
              <Link href="/teachers">View All Teachers</Link>
            </Button>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {teachers.map((t) => (
              <TeacherCard
                key={t.id}
                teacher={t}
                ctaHref={`/signup?teacher=${t.slug}`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="border-y border-[var(--border)] bg-[var(--surface-alt)]/40 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="gold">Transparent Monthly Plans</Badge>
            <h2 className="mt-3 text-3xl font-extrabold text-[var(--primary-dark)]">
              Simple Plans Starting at $15/Month
            </h2>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Switch currencies (USD, GBP, CAD, AUD, AED) or request a custom family schedule anytime.
            </p>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {plans.map((plan) => (
              <PlanCard key={plan.slug} plan={plan} />
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials Slot (transparent real-data slot) */}
      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="green">Verified Student &amp; Parent Feedback</Badge>
            <h2 className="mt-3 text-3xl font-extrabold text-[var(--primary-dark)]">
              Trusted by Families Worldwide
            </h2>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Verified class ratings are published directly from completed lessons in our platform.
            </p>
          </div>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {[
              {
                title: "Parent Oversight Ready",
                note: "Verified reviews from booked parent & student sessions populate here automatically as classes complete.",
              },
              {
                title: "Consistent Checkpoint Progress",
                note: "Every review is tied to a real completed `class_bookings` record—never fabricated testimonials.",
              },
              {
                title: "4.9+ Average Faculty Standard",
                note: "Teachers maintain verified quality through ongoing student ratings and admin review.",
              },
            ].map((slot) => (
              <Card key={slot.title} className="p-6">
                <div className="flex items-center gap-2 text-sm font-bold text-[var(--primary-dark)]">
                  <CheckCircle2 className="h-4 w-4 text-[var(--primary)]" />
                  {slot.title}
                </div>
                <p className="mt-2 text-sm text-[var(--muted)]">{slot.note}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Preview */}
      <section className="border-t border-[var(--border)] bg-[var(--surface)] py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-3xl font-extrabold text-[var(--primary-dark)]">
              Frequently Asked Questions
            </h2>
          </div>
          <div className="mt-8 space-y-4">
            {topFaqs.map((item) => (
              <Card key={item.id} className="p-5">
                <h3 className="text-base font-bold text-[var(--text)]">{item.question}</h3>
                <p className="mt-2 text-sm text-[var(--muted)]">{item.answer}</p>
              </Card>
            ))}
          </div>
          <div className="mt-6 text-center">
            <Button asChild variant="outline">
              <Link href="/faq">Read All FAQs</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="bg-[var(--primary-dark)] py-14 text-white">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-6 px-4 text-center sm:flex-row sm:px-6 sm:text-left lg:px-8">
          <div>
            <h2 className="text-2xl font-extrabold sm:text-3xl">
              Ready for Your First 1-on-1 Quran Lesson?
            </h2>
            <p className="mt-1.5 text-sm text-white/80">
              Sign up in 60 seconds and book a complimentary 25-minute trial class.
            </p>
          </div>
          <div className="flex shrink-0 gap-3">
            <Button asChild variant="gold" size="lg">
              <Link href="/signup">Start Free Trial</Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="border-white/30 bg-transparent text-white hover:bg-white/10">
              <Link href="/signup?role=TEACHER">Apply as Teacher</Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
