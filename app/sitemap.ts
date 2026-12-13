import type { MetadataRoute } from "next";

const BASE = "https://raksha.amplify.app";
const PAGES = ["", "/analyze", "/agencies", "/verify", "/learn", "/rules", "/impact", "/privacy", "/demo/bad", "/demo/risky", "/demo/good"];

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map((path) => ({ url: `${BASE}${path}`, changeFrequency: "weekly", priority: path === "" ? 1 : 0.6 }));
}
