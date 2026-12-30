import { isItemRow, pdfLink, todayEt } from "./opportunities";
import { readSolicitation, solicitationText, type PartInfo } from "./parts";
import { cleanSolicitation, readDetails, solicitationKey } from "./solicitation";
import { loadDay, loadParts, loadSolicitations, savePart, saveSolicitation } from "./store";

export type PrefetchResult = { read: number; failed: string[]; remaining: number };

// Reads the solicitation PDFs of one saved day that have not been read yet,
// for up to budgetMs, so each call fits inside one web request. Approved
// sources, unit and award history are saved per NSN as /api/part would; a
// photo is still looked up the first time someone opens the part.
// readText can be swapped for PDFs already on disk when testing locally.
export async function prefetchDay(
  date: string,
  budgetMs = 20000,
  readText: (pdf: string) => Promise<string> = solicitationText,
): Promise<PrefetchResult> {
  const started = Date.now();
  const day = await loadDay(date);
  if (!day) throw new Error("This day has not been imported yet.");
  const bySolicitation = new Map<string, { pdf: string; nsns: Set<string> }>();
  const today = todayEt();
  for (const row of day.rows) {
    // A closed RFQ can no longer be quoted, so its PDF is not worth a request.
    if (row.due && row.due < today) continue;
    const key = solicitationKey(row.solicitation);
    const pdf = pdfLink(cleanSolicitation(row.solicitation));
    if (!pdf) continue;
    const entry = bySolicitation.get(key) ?? { pdf, nsns: new Set<string>() };
    if (isItemRow(row)) entry.nsns.add(row.nsn);
    bySolicitation.set(key, entry);
  }
  const done = await loadSolicitations([...bySolicitation.keys()]);
  const todo = [...bySolicitation].filter(([key]) => !done.has(key));
  let read = 0;
  const failed: string[] = [];
  for (const [key, { pdf, nsns }] of todo) {
    if (Date.now() - started > budgetMs) break;
    try {
      const text = await readText(pdf);
      await saveSolicitation(key, readDetails(text));
      const saved = new Map(
        (await loadParts([...nsns])).map((p) => [p.nsn, p.data as PartInfo]),
      );
      for (const nsn of nsns) {
        const part = saved.get(nsn);
        if (part?.unit !== undefined && part.awards !== undefined) continue;
        const info = await readSolicitation(pdf, nsn, text).catch(() => null);
        if (info)
          await savePart(nsn, {
            ...info,
            photo: part?.photo ?? null,
            searched: part?.searched ?? false,
          });
      }
      read++;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      // A PDF DIBBS no longer has is recorded so later runs skip it;
      // anything else (a timeout, maintenance) is tried again next run.
      if (/HTTP 404/.test(message)) await saveSolicitation(key, { error: message });
      failed.push(`${key}: ${message}`);
    }
  }
  return { read, failed, remaining: todo.length - read - failed.length };
}
