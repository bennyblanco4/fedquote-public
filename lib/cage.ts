import type { Award, Source } from "./parts";
import { allParts } from "./store";

// Everything the saved solicitations say about one CAGE code: the names
// printed next to it, the NSNs it is an approved source for, and the awards
// it won in each NSN's procurement history.
export type CageRecord = {
  cage: string;
  name: string | null;
  approved: { nsn: string; partNumber: string }[];
  awards: (Award & { nsn: string })[];
};

// Solicitations print names in capitals; keep abbreviations that way.
const keepUpper = new Set(["LLC", "LLP", "LP", "USA", "US", "DBA", "OEM", "II", "III", "IV", "NA", "UK"]);
export const companyName = (value: string) =>
  value.replace(/[A-Za-z0-9&'.]+/g, (word) => {
    const bare = word.replace(/\./g, "").toUpperCase();
    if (keepUpper.has(bare)) return word.toUpperCase();
    if (/\d/.test(word)) return word;
    return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
  });

export const isCage = (value: string) => /^[A-Z0-9]{5}$/.test(value);

const globalCage = globalThis as unknown as {
  cageIndex?: { at: number; index: Promise<Map<string, CageRecord>> };
};

async function build() {
  const index = new Map<string, CageRecord>();
  const names = new Map<string, Map<string, number>>();
  const record = (cage: string) => {
    let entry = index.get(cage);
    if (!entry) index.set(cage, (entry = { cage, name: null, approved: [], awards: [] }));
    return entry;
  };
  for (const { nsn, data } of await allParts()) {
    for (const source of (data.sources ?? []) as Source[]) {
      const cage = source.cage.toUpperCase();
      if (!isCage(cage)) continue;
      const entry = record(cage);
      if (!entry.approved.some((a) => a.nsn === nsn))
        entry.approved.push({ nsn, partNumber: source.partNumber });
      const counts = names.get(cage) ?? new Map<string, number>();
      counts.set(source.name, (counts.get(source.name) ?? 0) + 1);
      names.set(cage, counts);
    }
    for (const award of (data.awards ?? []) as Award[]) {
      const cage = award.cage.toUpperCase();
      if (isCage(cage)) record(cage).awards.push({ ...award, nsn });
    }
  }
  // The same company is sometimes spelled differently; use the most common.
  for (const [cage, counts] of names)
    index.get(cage)!.name = [...counts].sort((a, b) => b[1] - a[1])[0][0];
  return index;
}

// Rebuilt at most hourly, like the pages that read it.
export function cageIndex() {
  const cached = globalCage.cageIndex;
  if (cached && Date.now() - cached.at < 3600_000) return cached.index;
  const index = build();
  globalCage.cageIndex = { at: Date.now(), index };
  index.catch(() => (globalCage.cageIndex = undefined));
  return index;
}
