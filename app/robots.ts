import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    // Keep crawlers out of the API and of private pages; everything else is public.
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/history", "/s/"] },
    sitemap: "https://raksha.amplify.app/sitemap.xml",
  };
}
