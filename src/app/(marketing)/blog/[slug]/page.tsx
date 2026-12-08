import { notFound } from "next/navigation";
import Link from "next/link";
import { MDXRemote } from "next-mdx-remote/rsc";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { JsonLd } from "@/components/seo/json-ld";
import { getAllBlogPosts, getBlogPostBySlug } from "@/lib/blog";
import { buildPageMetadata, breadcrumbJsonLd } from "@/lib/seo";

export function generateStaticParams() {
  return getAllBlogPosts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);
  if (!post) return {};
  return buildPageMetadata({
    title: `${post.title} | Qari Online Blog`,
    description: post.description,
    path: `/blog/${post.slug}`,
  });
}

function headingSlug(children: unknown): string {
  const text = typeof children === "string" ? children : String(children || "");
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);
  if (!post) notFound();

  const related = getAllBlogPosts()
    .filter((p) => p.slug !== post.slug)
    .slice(0, 2);

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Blog", path: "/blog" },
          { name: post.title, path: `/blog/${post.slug}` },
        ])}
      />
      <article className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8 space-y-3 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Badge variant="gold">{post.category}</Badge>
            <span className="text-[var(--muted)]">{post.readingTimeText}</span>
            <span className="text-[var(--muted)]">• {post.date}</span>
          </div>
          <h1 className="text-3xl font-extrabold text-[var(--primary-dark)] sm:text-4xl">
            {post.title}
          </h1>
          <p className="text-base text-[var(--muted)]">{post.description}</p>
          <p className="text-sm font-semibold text-[var(--text)]">
            By {post.author}{" "}
            <span className="font-normal text-[var(--muted)]">({post.authorRole})</span>
          </p>
        </div>

        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-5 text-[var(--text)] leading-relaxed">
            <MDXRemote
              source={post.content}
              components={{
                h2: ({ children }) => (
                  <h2
                    id={headingSlug(children)}
                    className="mt-8 scroll-mt-24 text-2xl font-bold text-[var(--primary-dark)]"
                  >
                    {children}
                  </h2>
                ),
                h3: ({ children }) => (
                  <h3
                    id={headingSlug(children)}
                    className="mt-6 scroll-mt-24 text-lg font-bold text-[var(--text)]"
                  >
                    {children}
                  </h3>
                ),
                p: ({ children }) => <p className="text-base text-[var(--text)]/90">{children}</p>,
                ul: ({ children }) => <ul className="list-disc pl-6 space-y-2">{children}</ul>,
                ol: ({ children }) => <ol className="list-decimal pl-6 space-y-2">{children}</ol>,
                li: ({ children }) => <li className="text-base text-[var(--text)]/90">{children}</li>,
              }}
            />
          </div>

          <aside className="lg:col-span-4 space-y-6">
            {post.headings.length > 0 && (
              <Card className="p-5 sticky top-24">
                <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--primary-dark)]">
                  Table of Contents
                </h2>
                <ul className="mt-3 space-y-2 text-sm">
                  {post.headings.map((h) => (
                    <li key={h.id} className={h.level === 3 ? "pl-3 text-xs" : ""}>
                      <a
                        href={`#${h.id}`}
                        className="text-[var(--muted)] hover:text-[var(--primary)]"
                      >
                        {h.text}
                      </a>
                    </li>
                  ))}
                </ul>
              </Card>
            )}

            {related.length > 0 && (
              <Card className="p-5 space-y-3">
                <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--primary-dark)]">
                  Related Articles
                </h2>
                {related.map((r) => (
                  <Link
                    key={r.slug}
                    href={`/blog/${r.slug}`}
                    className="block rounded-xl border border-[var(--border)] p-3 hover:bg-[var(--surface-alt)]"
                  >
                    <p className="text-xs font-semibold text-[var(--primary)]">{r.category}</p>
                    <p className="mt-1 text-sm font-bold text-[var(--text)]">{r.title}</p>
                  </Link>
                ))}
              </Card>
            )}
          </aside>
        </div>
      </article>
    </>
  );
}
