import type { MetadataRoute } from "next";
import { supplyGroups } from "./fsc";
import { guides } from "./guides/content";
import { todayEt } from "../lib/opportunities";
import { groupCounts, listedParts } from "../lib/store";
import { cageIndex } from "../lib/cage";

const BASE = "https://fedquote.com";
export const revalidate = 3600;

// Categories with saved requests, every saved NSN page, and CAGE pages with
// approved parts or awards.
async function dataPages(): Promise<MetadataRoute.Sitemap> {
  try {
    const counts = await groupCounts(todayEt());
    const categories = supplyGroups
      .filter((group) => (counts.get(group.code)?.total ?? 0) > 0)
      .map((group) => ({
        url: `${BASE}/category/${group.slug}`,
        changeFrequency: "daily" as const,
        priority: 0.6,
      }));
    const nsns = (await listedParts()).map(({ nsn, checkedAt }) => ({
      url: `${BASE}/nsn/${nsn}`,
      lastModified: checkedAt,
      changeFrequency: "weekly" as const,
      priority: 0.5,
    }));
    const cages = [...(await cageIndex()).values()]
      .filter((c) => c.approved.length > 0 || c.awards.length > 0)
      .map((c) => ({
        url: `${BASE}/cage/${c.cage}`,
        changeFrequency: "weekly" as const,
        priority: 0.4,
      }));
    return [...categories, ...nsns, ...cages];
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return [
    { url: BASE, changeFrequency: "daily", priority: 1 },
    { url: `${BASE}/category`, changeFrequency: "daily", priority: 0.7 },
    { url: `${BASE}/guides`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE}/tools/nsn-lookup`, changeFrequency: "daily", priority: 0.8 },
    { url: `${BASE}/tools/cage-lookup`, changeFrequency: "daily", priority: 0.8 },
    { url: `${BASE}/pricing`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${BASE}/privacy`, changeFrequency: "yearly", priority: 0.2 },
    ...guides.map((guide) => ({
      url: `${BASE}/guides/${guide.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    ...(await dataPages()),
  ];
}
