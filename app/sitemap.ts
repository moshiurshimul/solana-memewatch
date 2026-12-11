import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();
  const lastModified = new Date();

  const routes: Array<{
    path: string;
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
    priority: number;
  }> = [
    { path: "/", changeFrequency: "hourly", priority: 1.0 },
    { path: "/monitor", changeFrequency: "hourly", priority: 0.85 },
    { path: "/trading", changeFrequency: "hourly", priority: 0.85 },
    { path: "/profit", changeFrequency: "hourly", priority: 0.7 },
    { path: "/loss", changeFrequency: "hourly", priority: 0.7 },
    { path: "/inactive", changeFrequency: "daily", priority: 0.6 },
  ];

  return routes.map((route) => ({
    url: `${siteUrl}${route.path}`,
    lastModified,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
