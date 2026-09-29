import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/api/", "/uploads/resumes/", "/dashboard", "/login", "/register", "/courses/*/learn"],
      },
    ],
    sitemap: `${siteConfig.url}/sitemap.xml`,
  };
}
