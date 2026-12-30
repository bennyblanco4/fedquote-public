import { requestHasPro } from "../../../lib/billing";
import { isItemRow } from "../../../lib/opportunities";
import type { PartInfo } from "../../../lib/parts";
import { savedDetails, solicitationKey, type Details } from "../../../lib/solicitation";
import { loadParts, loadSolicitationRows, loadSolicitations } from "../../../lib/store";

export const runtime = "nodejs";
const noStore = { "Cache-Control": "no-store" };

export type RfqPro = {
  buyer: Pick<Details, "buyer" | "buyerCode" | "email" | "phone">;
  shipTo: Details["shipTo"];
  requiredBy: string | null;
  parts: { nsn: string; sources: PartInfo["sources"]; awards: NonNullable<PartInfo["awards"]>; unit: string | null }[];
};

// The Pro-only sections of an RFQ page. Reads the database only.
export async function GET(request: Request) {
  if (!(await requestHasPro(request)))
    return Response.json({ message: "Part of Pro." }, { status: 403, headers: noStore });
  const solicitation = new URL(request.url).searchParams.get("solicitation") || "";
  if (!/^[A-Z0-9]{6}-\d{2}-[A-Z]-[A-Z0-9]{4}$/.test(solicitation))
    return Response.json({ message: "Invalid solicitation." }, { status: 400, headers: noStore });
  const rows = await loadSolicitationRows(solicitation);
  if (!rows.length) return Response.json({ message: "Not found." }, { status: 404, headers: noStore });
  const details = savedDetails(
    (await loadSolicitations([solicitationKey(solicitation)])).get(solicitationKey(solicitation)),
  );
  const parts = await loadParts([...new Set(rows.filter(isItemRow).map((r) => r.nsn))]);
  const body: RfqPro = {
    buyer: {
      buyer: details?.buyer ?? null,
      buyerCode: details?.buyerCode ?? null,
      email: details?.email ?? null,
      phone: details?.phone ?? null,
    },
    shipTo: details?.shipTo ?? null,
    requiredBy: details?.requiredBy ?? null,
    parts: parts.map(({ nsn, data }) => {
      const part = data as PartInfo;
      return { nsn, sources: part.sources ?? [], awards: part.awards ?? [], unit: part.unit ?? null };
    }),
  };
  return Response.json(body, { headers: noStore });
}
