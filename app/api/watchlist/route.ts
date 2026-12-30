import { signedInUser } from "../../../lib/auth";
import { requestHasPro } from "../../../lib/billing";
import { savedDetails, solicitationKey } from "../../../lib/solicitation";
import {
  changeWatchlist,
  loadSolicitations,
  loadWatchlist,
  loadWatchlistRows,
} from "../../../lib/store";

export const runtime = "nodejs";

// The signed-in user's watchlist, so saved RFQs follow the account across
// devices instead of living in one browser. Rows cover every issue date;
// details read from the solicitation PDFs are for Pro members only.
export async function GET(request: Request) {
  const user = await signedInUser(request);
  if (!user) return Response.json({ message: "Sign in first." }, { status: 401 });
  const [ids, rows] = await Promise.all([loadWatchlist(user.uid), loadWatchlistRows(user.uid)]);
  const details: Record<string, unknown> = {};
  if (await requestHasPro(request)) {
    const keys = [...new Set(rows.map((r) => solicitationKey(r.solicitation)))];
    for (const [key, value] of await loadSolicitations(keys)) {
      const saved = savedDetails(value);
      if (saved) details[key] = saved;
    }
  }
  return Response.json({ ids, rows, details });
}

// Body: { add?: string[], remove?: string[] } of RFQ ids.
export async function POST(request: Request) {
  const user = await signedInUser(request);
  if (!user) return Response.json({ message: "Sign in first." }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const ids = (value: unknown) =>
    Array.isArray(value)
      ? value.filter((id): id is string => typeof id === "string" && id.length > 0 && id.length <= 200)
      : [];
  const add = ids(body.add).slice(0, 1000),
    remove = ids(body.remove).slice(0, 1000);
  if (!add.length && !remove.length)
    return Response.json({ message: "Nothing to change." }, { status: 400 });
  await changeWatchlist(user.uid, add, remove);
  return Response.json({ ok: true });
}
