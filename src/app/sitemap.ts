import type { MetadataRoute } from "next";
import { SOMME_SERVICE_TILES } from "@/lib/somme-tiles";

export const dynamic = "force-static";

function normalizeWithTrailingSlash(path: string): string {
  if (!path || path === "/") return "/";
  const clean = path.startsWith("/") ? path : `/${path}`;
  return clean.endsWith("/") ? clean : `${clean}/`;
}

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = "https://sortirdanslasomme.toutpres.org";
  const lastModified = new Date();

  const fixedRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      lastModified,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${baseUrl}/services/`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/carte/`,
      lastModified,
      changeFrequency: "daily",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/proposer/`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/installer/`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.5,
    },
  ];

  const existingPaths = new Set([
    "/",
    "/services/",
    "/carte/",
    "/proposer/",
    "/installer/",
  ]);

  const serviceTileRoutes: MetadataRoute.Sitemap = SOMME_SERVICE_TILES.map(
    (tile) => normalizeWithTrailingSlash(tile.href)
  )
    .filter((href) => !existingPaths.has(href))
    .map((href) => ({
      url: `${baseUrl}${href}`,
      lastModified,
      changeFrequency: "daily",
      priority: 0.85,
    }));

  return [...fixedRoutes, ...serviceTileRoutes];
}
