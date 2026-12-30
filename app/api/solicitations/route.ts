import { requestHasPro } from "../../../lib/billing";
import { savedDetails, solicitationKey } from "../../../lib/solicitation";
import { loadDay, loadSolicitations } from "../../../lib/store";

export const runtime = "nodejs";
const noStore = { "Cache-Control": "no-store" };

// Details already read from the solicitation PDFs of one saved day, keyed by
// solicitation number without dashes. Reads the database only.
export async function GET(request: Request) {
  if (!(await requestHasPro(request)))
    return Response.json({ message: "The full dashboard is part of Pro." }, { status: 403 });
  const date = new URL(request.url).searchParams.get("date") || "";
  if (!/^\d{2}-\d{2}-\d{4}$/.test(date))
    return Response.json({ message: "Invalid date." }, { status: 400 });
  const day = await loadDay(date);
  const keys = [...new Set((day?.rows ?? []).map((r) => solicitationKey(r.solicitation)))];
  const details: Record<string, unknown> = {};
  for (const [key, value] of await loadSolicitations(keys)) {
    const saved = savedDetails(value);
    if (saved) details[key] = saved;
  }
  return Response.json({ details }, { headers: noStore });
}
