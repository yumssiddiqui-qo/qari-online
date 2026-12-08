import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { JsonLd } from "@/components/seo/json-ld";
import { FAQ_ITEMS } from "@/data/faq";
import { buildPageMetadata, breadcrumbJsonLd, faqJsonLd } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Frequently Asked Questions | Qari Online",
  description:
    "Answers about free trial classes, pricing in USD/GBP/CAD/AUD/AED, teacher KYC verification, female Quran teachers, and child safeguarding.",
  path: "/faq",
});

export default function FaqPage() {
  const categories = Array.from(new Set(FAQ_ITEMS.map((i) => i.category)));

  return (
    <>
      <JsonLd data={faqJsonLd(FAQ_ITEMS)} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "FAQ", path: "/faq" },
        ])}
      />
      <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="space-y-3 mb-10">
          <Badge variant="green">Help Center</Badge>
          <h1 className="text-4xl font-extrabold text-[var(--primary-dark)]">
            Frequently Asked Questions
          </h1>
          <p className="text-base text-[var(--muted)]">
            Everything parents, adult learners, and teachers need to know before getting started.
          </p>
        </div>

        <div className="space-y-10">
          {categories.map((cat) => (
            <div key={cat} className="space-y-4">
              <h2 className="text-xl font-bold text-[var(--primary-dark)]">{cat}</h2>
              {FAQ_ITEMS.filter((i) => i.category === cat).map((item) => (
                <Card key={item.id} className="p-5">
                  <h3 className="text-base font-bold text-[var(--text)]">{item.question}</h3>
                  <p className="mt-2 text-sm text-[var(--muted)]">{item.answer}</p>
                </Card>
              ))}
            </div>
          ))}
        </div>

        <div className="mt-12 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-[var(--text)]">Still have a question?</h2>
            <p className="text-sm text-[var(--muted)]">
              Send a message to our support team or chat with our assistant in the bottom right.
            </p>
          </div>
          <Button asChild variant="primary">
            <Link href="/contact">Contact Support</Link>
          </Button>
        </div>
      </section>
    </>
  );
}
