import { timingSafeEqual } from "node:crypto";
import { prefetchDay } from "../../../../lib/prefetch";

export const runtime = "nodejs";
export const maxDuration = 60;
const noStore = { "Cache-Control": "no-store" };

// Only the sync job may start PDF reads; it sends the SYNC_SECRET config var.
function allowed(request: Request) {
  const secret = process.env.SYNC_SECRET;
  const sent = request.headers.get("x-sync-secret");
  if (!secret || !sent) return false;
  const a = Buffer.from(secret);
  const b = Buffer.from(sent);
  return a.length === b.length && timingSafeEqual(a, b);
}

let running: Promise<unknown> | null = null;

// Reads the next batch of unread solicitation PDFs for a saved day.
// scripts/prefetch-pdfs.mjs calls this until nothing remains.
export async function POST(request: Request) {
  if (!allowed(request))
    return Response.json({ message: "Not allowed." }, { status: 403, headers: noStore });
  const date = new URL(request.url).searchParams.get("date") || "";
  if (!/^\d{2}-\d{2}-\d{4}$/.test(date))
    return Response.json({ message: "Use date=MM-DD-YYYY." }, { status: 400, headers: noStore });
  if (running)
    return Response.json({ message: "A batch is already running." }, { status: 409, headers: noStore });
  try {
    running = prefetchDay(date);
    return Response.json(await running, { headers: noStore });
  } catch (error) {
    return Response.json(
      { message: error instanceof Error ? error.message : "Could not read PDFs." },
      { status: 502, headers: noStore },
    );
  } finally {
    running = null;
  }
}
