// Details read from a DLA solicitation PDF that the DIBBS listing does not
// show. Weapons Support (automated, "T") and Troop Support (manual, "Q")
// print the same facts in two layouts, so most fields try both.

// Days saved before the parser fix still carry "--»Attachments" on some numbers.
export const cleanSolicitation = (s: string) => s.split(/-*\s*»/)[0].trim();
// Details are stored under the solicitation number without dashes.
export const solicitationKey = (s: string) =>
  cleanSolicitation(s).replace(/[^A-Z0-9]/gi, "").toUpperCase();

export type Line ={ clin: string; nsn: string; quantity: number; unit: string };
export type ShipTo = { city: string; state: string; zip: string };

export type Details = {
  buyer: string | null;
  buyerCode: string | null;
  email: string | null;
  phone: string | null;
  office: string | null;
  // DPAS rating; DX outranks DO.
  priority: string | null;
  naics: string | null;
  lines: Line[];
  // Days after award; the longest when line items differ.
  deliveryDays: number | null;
  fob: "ORIGIN" | "DESTINATION" | null;
  inspection: "ORIGIN" | "DESTINATION" | null;
  shipTo: ShipTo | null;
  // The customer's required delivery date, YYYY-MM-DD.
  requiredBy: string | null;
  critical: boolean;
  firstArticle: boolean;
  shelfLifeMonths: number | null;
  packaging: string | null;
  // Full item name; the DIBBS listing cuts titles at 20 characters.
  description: string | null;
  // Specifications and standards the item is made to.
  specs: string[];
  // Drawings in the technical data package, by the CAGE that owns them.
  drawings: Drawing[];
};
export type Drawing = { cage: string; number: string; revision: string };

// Details saved by an earlier version of readDetails lack the newer fields.
// Returns null for a solicitation whose PDF could not be read.
export function savedDetails(value: unknown): Details | null {
  if (!value || (value as { error?: string }).error) return null;
  return { description: null, specs: [], drawings: [], lines: [], ...(value as Partial<Details>) } as Details;
}

const one = (text: string, re: RegExp) => re.exec(text)?.[1] ?? null;
const usDate = (s: string | null) =>
  s ? `${s.slice(6, 10)}-${s.slice(0, 2)}-${s.slice(3, 5)}` : null;
// Marking, packaging and sampling standards appear on nearly every item.
const BOILERPLATE_SPECS = /^MIL-STD-(129|130|2073|1916|105)(?!\d)/;

function readSpecs(text: string): string[] {
  const found = [
    // "IAW BASIC SPEC NR MIL-PRF-900F NOT 2", "IAW REFERENCE STD NR MIL-STD-129R(3)"
    ...[...text.matchAll(/IAW (?:BASIC |REFERENCE )?(?:SPEC|STD)\S* NR ([A-Z0-9][A-Z0-9-]+[A-Z0-9])/g)].map(
      (m) => m[1],
    ),
    // Specs named in the text, except ones replaced "IN LIEU OF" another.
    ...[...text.matchAll(/(IN LIEU OF\s+)?\b(MIL-(?:PRF|DTL|STD|SPEC|[A-Z])-\d+[A-Z]?)\b/g)]
      .filter((m) => !m[1])
      .map((m) => m[2]),
  ];
  return [...new Set(found)].filter((s) => !BOILERPLATE_SPECS.test(s));
}

function readDrawings(text: string): Drawing[] {
  const found = new Map<string, Drawing>();
  // "IAW REFERENCE DRAWING NR 76823 10Y201\nREVISION NR AG DTD 09/27/1985";
  // an unrevised drawing reads "REVISION NR DTD ...".
  for (const m of text.matchAll(
    /IAW REFERENCE DRAWING NR ([0-9A-Z]{5}) (\S+)\s*\n\s*REVISION NR\s*(\S*?)\s*DTD/g,
  ))
    found.set(`${m[1]}:${m[2]}`, { cage: m[1], number: m[2], revision: m[3] });
  return [...found.values()];
}

function readDescription(text: string): string | null {
  const name =
    one(text, /NSN\/MATERIAL:\s*\d{13}\s*\n\s*ITEM DESCRIPTION\s*\n([^\n]+)/) ??
    // Manual layout: the name is the line under "0001 8345-00-926-9217 702.000 EA $"
    one(text, /^\s*\d{4}\s+\d{4}-\d{2}-\d{3}-\d{4}\s+[\d,]+\.\d+\s+[0-9A-Z]{2}\s+\$[^\n]*\n([^\n]+)/m);
  return name?.trim() || null;
}

function readLines(text: string): Line[] {
  const lines = new Map<string, Line>();
  // "0001 7018924080 0001 FT 300.000 NSN/MATERIAL:5330013912887"
  for (const m of text.matchAll(
    /^\s*(\d{4})\s+\d{10}\s+\d{4}\s+([0-9A-Z]{2})\s+([\d,]+\.\d+)\s[\s\S]{0,300}?NSN\/MATERIAL:\s*(\d{13})/gm,
  ))
    lines.set(m[1], { clin: m[1], unit: m[2], quantity: Number(m[3].replace(/,/g, "")), nsn: m[4] });
  // "0001 8345-00-926-9217 702.000 EA $"
  for (const m of text.matchAll(
    /^\s*(\d{4})\s+(\d{4}-\d{2}-\d{3}-\d{4})\s+([\d,]+\.\d+)\s+([0-9A-Z]{2})\s+\$/gm,
  ))
    if (!lines.has(m[1]))
      lines.set(m[1], {
        clin: m[1],
        unit: m[4],
        quantity: Number(m[3].replace(/,/g, "")),
        nsn: m[2].replace(/-/g, ""),
      });
  return [...lines.values()];
}

function readShipTo(text: string): ShipTo | null {
  const start = text.search(/(?:FREIGHT SHIPPING ADDRESS|PARCEL POST ADDRESS|SHIP TO):/);
  if (start < 0) return null;
  // City lines look like "NATIONAL CITY CA 91950" or "FPO AE 09534".
  const m = /^(.+?)\s+([A-Z]{2})\s+(\d{5})(?:-\d{4})?\s*$/m.exec(text.slice(start, start + 500));
  return m ? { city: m[1].trim(), state: m[2], zip: m[3] } : null;
}

export function readDetails(raw: string): Details {
  const text = raw.replace(/[ \t]{2,}/g, " ");
  const days = [
    ...text.matchAll(/DELIVERY \(IN DAYS\):\s*(\d+)/g),
    ...text.matchAll(/DELIVERY DATE:\s*(\d+)\s+DAYS ADO/g),
  ].map((m) => Number(m[1]));
  const name = one(text, /Name:\s*(.+?)\s+Buyer Code:/);
  const troopBuyer = /Buyer:\s*(.+?)\s+([A-Z]{3,4}\d{3,4})\s+Tel:/.exec(text);
  return {
    buyer: name ?? troopBuyer?.[1] ?? null,
    buyerCode: one(text, /Buyer Code:\s*(\S+)/) ?? troopBuyer?.[2] ?? null,
    email: one(text, /Email:\s*(\S+@\S+?)\.?\s/i)?.toLowerCase() ?? null,
    phone: one(text, /Tel:\s*((?:DSN\s*|\+1\s*)?[\d-]{7,12})\b/),
    office: one(
      text,
      /\b(DLA (?:LAND AND MARITIME|AVIATION|TROOP SUPPORT|WEAPONS SUPPORT|DISTRIBUTION|ENERGY|LAND|MARITIME)\b[A-Z ,]*?)\s*\n/,
    ),
    priority: one(text, /\b(D[OX]-[A-Z]\d)\b/),
    naics: one(text, /CLASSIFICATION SYSTEM\s*(\d{6})/),
    lines: readLines(text),
    deliveryDays: days.length ? Math.max(...days) : null,
    fob: one(text, /\bFOB:\s*(ORIGIN|DESTINATION)/) as Details["fob"],
    inspection: one(text, /INSPECTION POINT:\s*(ORIGIN|DESTINATION)/) as Details["inspection"],
    shipTo: readShipTo(text),
    requiredBy: usDate(
      one(text, /Required Delivery Date:\s*(\d{2}\/\d{2}\/\d{4})/) ??
        one(text, /Need Ship Date\s*\.?\s*\n\s*\d{4}\s+\d{10}\s+\d{4}\s+.*?(\d{2}\/\d{2}\/\d{4})/),
    ),
    critical: /CRITICAL APPLICATION ITEM/.test(text),
    // The clause, or Troop Support's own section E08, makes a first article
    // test part of the buy. The generic Section A notice about automated
    // awards mentions first articles without requiring one.
    firstArticle: /52\.209-4|FIRST ARTICLE TESTING REQUIREMENTS|FIRST ARTICLE TEST(?:ING)?\s*(?:\(FAT\)\s*)?(?:IS\s+)?REQUIRED/i.test(
      text,
    ),
    shelfLifeMonths: Number(one(text, /shelf life of (\d+) months/i)) || null,
    packaging: one(text, /PKGING DATA - (MIL-STD-2073-\w+)/),
    description: readDescription(text),
    specs: readSpecs(text),
    drawings: readDrawings(text),
  };
}
