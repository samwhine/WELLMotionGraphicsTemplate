import type { MetadataRoute } from "next";

const siteUrl = "https://well-motion-graphics-template.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return ["/", "/motion", "/studio", "/video", "/audio", "/tools", "/projects"].map((path) => ({
    url: `${siteUrl}${path}`,
    lastModified: now,
    changeFrequency: path === "/motion" || path === "/studio" ? "weekly" : "monthly",
    priority: path === "/" ? 1 : path === "/studio" || path === "/motion" ? 0.9 : 0.5,
  }));
}
