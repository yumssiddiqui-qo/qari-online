import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Qari Online — Live 1-on-1 Quran Classes",
    short_name: "Qari Online",
    description:
      "Live one-to-one online Quran classes with KYC-verified teachers, synced Tajweed Mushaf, and offline Tajweed learning.",
    start_url: "/app",
    display: "standalone",
    background_color: "#FAF9F5",
    theme_color: "#176B50",
    orientation: "portrait-primary",
    icons: [
      {
        src: "/icons/icon-192.svg",
        sizes: "192x192",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.svg",
        sizes: "512x512",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}
