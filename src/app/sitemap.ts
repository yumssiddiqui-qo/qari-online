import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";
import { SEO_LANDING_PAGES } from "@/data/seo-pages";
import { getAllBlogPosts } from "@/lib/blog";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const staticRoutes = [
    "",
    "/why-us",
    "/teachers",
    "/pricing",
    "/blog",
    "/faq",
    "/contact",
    "/signup",
    "/login",
    "/privacy",
    "/terms",
    "/child-safeguarding",
  ];

  const seoRoutes = Object.keys(SEO_LANDING_PAGES).map((slug) => `/${slug}`);
  const blogRoutes = getAllBlogPosts().map((post) => `/blog/${post.slug}`);

  return [...staticRoutes, ...seoRoutes, ...blogRoutes].map((route) => ({
    url: `${SITE_URL}${route}`,
    lastModified: now,
    changeFrequency: route === "" ? "daily" : "weekly",
    priority: route === "" ? 1.0 : route.startsWith("/blog/") ? 0.7 : 0.8,
  }));
}
