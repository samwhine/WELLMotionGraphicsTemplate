import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", allow: "/" }], sitemap: "https://wellmotiongraphicstemplate.vercel.app/sitemap.xml" };
}
