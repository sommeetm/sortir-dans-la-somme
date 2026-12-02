import type { MetadataRoute } from "next";
import { SOMME_SERVICE_TILES } from "@/lib/somme-tiles";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = "https://sommeetm.github.io/sortir-dans-la-somme";
  const lastModified = new Date();

  const fixedRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      lastModified,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${baseUrl}/services`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/carte`,
      lastModified,
      changeFrequency: "daily",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/proposer`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/installer`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.5,
    },
  ];

  const existingPaths = new Set(["/", "/services", "/carte", "/proposer", "/installer"]);

  const serviceTileRoutes: MetadataRoute.Sitemap = SOMME_SERVICE_TILES.filter(
    (tile) => !existingPaths.has(tile.href)
  ).map((tile) => ({
    url: `${baseUrl}${tile.href}`,
    lastModified,
    changeFrequency: "daily",
    priority: 0.85,
  }));

  return [...fixedRoutes, ...serviceTileRoutes];
}
