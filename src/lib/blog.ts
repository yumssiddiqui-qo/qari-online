import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import readingTime from "reading-time";

export interface BlogHeading {
  id: string;
  text: string;
  level: 2 | 3;
}

export interface BlogPostMeta {
  slug: string;
  title: string;
  description: string;
  date: string;
  category: string;
  author: string;
  authorRole: string;
  tags: string[];
  readingTimeText: string;
}

export interface BlogPostFull extends BlogPostMeta {
  content: string;
  headings: BlogHeading[];
}

const BLOG_DIR = path.join(process.cwd(), "content", "blog");

function extractHeadings(markdown: string): BlogHeading[] {
  const headings: BlogHeading[] = [];
  for (const line of markdown.split("\n")) {
    const h2 = line.match(/^##\s+(.+)$/);
    const h3 = line.match(/^###\s+(.+)$/);
    if (h2) {
      const text = h2[1].trim();
      const id = text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      headings.push({ id, text, level: 2 });
    } else if (h3) {
      const text = h3[1].trim();
      const id = text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      headings.push({ id, text, level: 3 });
    }
  }
  return headings;
}

export function getAllBlogPosts(): BlogPostMeta[] {
  if (!fs.existsSync(BLOG_DIR)) return [];
  const files = fs.readdirSync(BLOG_DIR).filter((f) => f.endsWith(".mdx"));

  const posts = files.map((file) => {
    const slug = file.replace(/\.mdx$/, "");
    const raw = fs.readFileSync(path.join(BLOG_DIR, file), "utf8");
    const { data, content } = matter(raw);
    const rt = readingTime(content);

    return {
      slug,
      title: String(data.title || slug),
      description: String(data.description || ""),
      date: String(data.date || "2026-12-01"),
      category: String(data.category || "Quran Learning"),
      author: String(data.author || "Qari Online Editorial"),
      authorRole: String(data.authorRole || "Instructor"),
      tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
      readingTimeText: rt.text,
    };
  });

  return posts.sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function getBlogPostBySlug(slug: string): BlogPostFull | null {
  const fullPath = path.join(BLOG_DIR, `${slug}.mdx`);
  if (!fs.existsSync(fullPath)) return null;
  const raw = fs.readFileSync(fullPath, "utf8");
  const { data, content } = matter(raw);
  const rt = readingTime(content);

  return {
    slug,
    title: String(data.title || slug),
    description: String(data.description || ""),
    date: String(data.date || "2026-12-01"),
    category: String(data.category || "Quran Learning"),
    author: String(data.author || "Qari Online Editorial"),
    authorRole: String(data.authorRole || "Instructor"),
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    readingTimeText: rt.text,
    content,
    headings: extractHeadings(content),
  };
}
