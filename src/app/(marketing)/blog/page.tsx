import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { JsonLd } from "@/components/seo/json-ld";
import { getAllBlogPosts } from "@/lib/blog";
import { buildPageMetadata, breadcrumbJsonLd } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Quran Learning Blog & Tajweed Guides | Qari Online",
  description:
    "Guides for parents, beginners, and Hifz students on choosing a teacher, mastering Tajweed rules, and building a daily Quran routine.",
  path: "/blog",
});

export default function BlogIndexPage() {
  const posts = getAllBlogPosts();
  const categories = Array.from(new Set(posts.map((p) => p.category)));

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Blog", path: "/blog" },
        ])}
      />
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="max-w-3xl space-y-3 mb-10">
          <Badge variant="gold">Knowledge Hub</Badge>
          <h1 className="text-4xl font-extrabold text-[var(--primary-dark)]">
            Qari Online Blog &amp; Study Guides
          </h1>
          <p className="text-base text-[var(--muted)]">
            Practical Tajweed breakdowns, Hifz frameworks, and parent safeguarding checklists written by our verified instructors.
          </p>
          <div className="flex flex-wrap gap-2 pt-2">
            {categories.map((cat) => (
              <Badge key={cat} variant="green">
                {cat}
              </Badge>
            ))}
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {posts.map((post) => (
            <Card key={post.slug} className="p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-[var(--muted)]">
                  <Badge variant="gold">{post.category}</Badge>
                  <span>{post.readingTimeText}</span>
                </div>
                <h2 className="mt-4 text-xl font-bold text-[var(--text)]">
                  <Link href={`/blog/${post.slug}`} className="hover:text-[var(--primary)]">
                    {post.title}
                  </Link>
                </h2>
                <p className="mt-2 text-sm text-[var(--muted)]">{post.description}</p>
              </div>
              <div className="mt-6 border-t border-[var(--border)] pt-4 flex items-center justify-between text-xs text-[var(--muted)]">
                <span className="font-semibold text-[var(--text)]">{post.author}</span>
                <span>{post.date}</span>
              </div>
            </Card>
          ))}
        </div>
      </section>
    </>
  );
}
