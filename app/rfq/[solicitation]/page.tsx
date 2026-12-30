import { cache, type ReactNode } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { supplyGroup, supplyGroups } from "../../fsc";
import { dueText, formatDate, setAsideParts } from "../../rfq-list";
import { SiteShell } from "../../site-shell";
import styles from "../../content.module.css";
import shell from "../../landing.module.css";
import {
  awardMethod,
  daysLeft,
  isItemRow,
  isNsn,
  pdfLink,
  techDocsLink,
} from "../../../lib/opportunities";
import type { PartInfo } from "../../../lib/parts";
import { savedDetails, solicitationKey } from "../../../lib/solicitation";
import { loadParts, loadSolicitationRows, loadSolicitations } from "../../../lib/store";
import { unitName } from "../../../lib/units";
import { ProSections } from "./pro-sections";

// Built from the database only: the rows the sync saved and what was read
// from the solicitation PDF. Buyer, delivery address, awards and sources are
// Pro and never reach this HTML; ProSections loads them for Pro members.
export const revalidate = 3600;
export async function generateStaticParams() {
  return [];
}

const SOLICITATION = /^[A-Z0-9]{6}-\d{2}-[A-Z]-[A-Z0-9]{4}$/;

const load = cache(async (solicitation: string) => {
  const rows = await loadSolicitationRows(solicitation);
  if (!rows.length) return null;
  const key = solicitationKey(solicitation);
  const details = savedDetails((await loadSolicitations([key])).get(key));
  const parts = (await loadParts([...new Set(rows.filter(isItemRow).map((r) => r.nsn))])).map(
    (p) => p.data as PartInfo,
  );
  return {
    rows,
    details,
    awards: parts.reduce((n, p) => n + (p.awards?.length ?? 0), 0),
    sources: parts.reduce((n, p) => n + p.sources.length, 0),
    // The PDF's item description is the full name; the listing cuts it short.
    name: titleCase((details?.description ?? rows[0].title).replace(/,(?=\S)/g, ", ")),
  };
});

const titleCase = (value: string) =>
  value.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());
const fullDate = (value: string) =>
  new Date(value + "T12:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

type Props = { params: Promise<{ solicitation: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { solicitation } = await params;
  const data = SOLICITATION.test(solicitation) ? await load(solicitation) : null;
  if (!data) return { title: "RFQ not found", robots: { index: false } };
  return {
    title: `${solicitation}: ${data.name}`,
    description: `DLA request for quotes ${solicitation} for ${data.name}: quantity, deadline, delivery terms and requirements.`,
    alternates: { canonical: `/rfq/${solicitation}` },
    // RFQs close within weeks, so these pages stay out of search results.
    robots: { index: false, follow: true },
  };
}

export default async function RfqPage({ params }: Props) {
  const { solicitation } = await params;
  const data = SOLICITATION.test(solicitation) ? await load(solicitation) : null;
  if (!data) notFound();

  const { rows, details: d } = data;
  const first = rows[0];
  const category = supplyGroups.find((g) => g.code === first.fsc.slice(0, 2));
  const days = daysLeft(first.due);
  const pdf = first.pdf ?? pdfLink(solicitation);
  const docs = rows.some((r) => r.docs) && techDocsLink(solicitation);
  const digits = (nsn: string) => nsn.replace(/[^0-9]/g, "").slice(0, 13);
  const unitOf = (nsn: string) => d?.lines.find((l) => l.nsn === digits(nsn))?.unit ?? null;
  // The PDF's full item name belongs to its first line item.
  const describedItem = (nsn: string) => !!d?.description && d.lines[0]?.nsn === digits(nsn);

  const facts: [string, ReactNode][] = [
    ["Status", first.status],
    ["Issued", formatDate(first.issued)],
    ["Return by", `${formatDate(first.due)} · ${dueText(days)}`],
    ["Award method", awardMethod(solicitation) ?? "Not shown"],
    ["Supply class", `FSC ${first.fsc} · ${supplyGroup(first.fsc).label}`],
    [
      "Who can bid",
      <span className="set-asides" key="aside">
        {setAsideParts(first.setAside).map((part) => (
          <span key={part.label} className={`badge ${part.open ? "neutral" : "blue"}`}>
            {part.label}
          </span>
        ))}
      </span>,
    ],
    ["Issuing office", d?.office],
    ["Delivery", d?.deliveryDays != null && `${d.deliveryDays} days after award`],
    [
      "FOB",
      d?.fob && (d.fob === "ORIGIN" ? "Origin, government pays freight" : "Destination, you pay freight"),
    ],
    ["Inspection", d?.inspection && (d.inspection === "ORIGIN" ? "At your facility" : "At destination")],
    ["Priority", d?.priority && (d.priority.startsWith("DX") ? `${d.priority}, highest priority` : d.priority)],
    ["NAICS", d?.naics],
  ];
  const requirements: [string, ReactNode][] = d
    ? [
        ["First article test", d.firstArticle ? "Required" : "Not required"],
        ["Critical application item", d.critical ? "Yes" : "No"],
        ["Shelf life", d.shelfLifeMonths && `${d.shelfLifeMonths} months`],
        ["Packaging", d.packaging],
        ["Specifications", d.specs.length > 0 && d.specs.join(", ")],
      ]
    : [];

  return (
    <SiteShell>
      <main className={`${styles.page} ${shell.alt}`}>
        <div className={shell.wrap}>
          <nav className={styles.crumbs} aria-label="Breadcrumb">
            <a href="/dashboard">Dashboard</a>
            <span>/</span>
            {category && (
              <>
                <a href={`/category/${category.slug}`}>{category.label}</a>
                <span>/</span>
              </>
            )}
            <span>{solicitation}</span>
          </nav>
          <h1 className={styles.title}>{data.name}</h1>
          <p className={styles.lede}>
            DLA request for quotes {solicitation}
            {first.purchaseRequest && `, purchase request ${first.purchaseRequest}`}.
          </p>

          <dl className={styles.facts}>
            {facts
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div className={styles.fact} key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
          </dl>

          <section className={styles.section}>
            <h2>{rows.length === 1 ? "Item" : `Items (${rows.length})`}</h2>
            <div className="results card">
              <div className="table-scroll">
                <table className="list">
                  <thead>
                    <tr>
                      <th>NSN</th>
                      <th>Item</th>
                      <th className="num">Quantity</th>
                      <th>Purchase request</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => {
                      const unit = unitOf(r.nsn);
                      const nsn = r.nsn.split(" ")[0];
                      return (
                        <tr key={r.id}>
                          <td className="mono">
                            {isNsn(nsn) ? (
                              <a className={styles.link} href={`/nsn/${nsn}`}>
                                {nsn}
                              </a>
                            ) : (
                              r.nsn
                            )}
                          </td>
                          <td>{describedItem(r.nsn) ? data.name : titleCase(r.title)}</td>
                          <td className="num">
                            {r.quantity?.toLocaleString() ?? "–"}
                            {unit ? ` ${unitName(unit)}` : ""}
                          </td>
                          <td className="mono">{r.purchaseRequest}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {requirements.some(([, v]) => v) && (
            <section className={styles.section}>
              <h2>Requirements</h2>
              <dl className={styles.facts}>
                {requirements
                  .filter(([, v]) => v)
                  .map(([k, v]) => (
                    <div className={styles.fact} key={k}>
                      <dt>{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
              </dl>
            </section>
          )}

          {d && d.drawings.length > 0 && (
            <section className={styles.section}>
              <h2>Drawings ({d.drawings.length})</h2>
              <p className={styles.note}>
                The technical data package lists these drawings. Get them from the technical
                documents link below.
              </p>
              <div className="results card">
                <div className="table-scroll">
                  <table className="list">
                    <thead>
                      <tr>
                        <th>Drawing</th>
                        <th>Revision</th>
                        <th>Owner CAGE</th>
                      </tr>
                    </thead>
                    <tbody>
                      {d.drawings.map((g) => (
                        <tr key={`${g.cage}:${g.number}`}>
                          <td className="mono">{g.number}</td>
                          <td>{g.revision || "None"}</td>
                          <td className="mono">
                            <a className={styles.link} href={`/cage/${g.cage}`}>
                              {g.cage}
                            </a>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          <ProSections
            solicitation={solicitation}
            locks={{
              buyer: !!(d?.buyer || d?.email),
              delivery: !!(d?.shipTo || d?.requiredBy),
              awards: data.awards,
              sources: data.sources,
            }}
          />

          {!d && (
            <p className={`${styles.note} ${styles.section}`}>
              The details from this solicitation PDF have not been read yet. They appear
              here after the next sync.
            </p>
          )}

          <p className={`${styles.note} ${styles.section} ${styles.related}`}>
            {pdf && (
              <a className={styles.link} href={pdf} target="_blank" rel="noreferrer">
                Open the solicitation PDF
              </a>
            )}
            {docs && (
              <a className={styles.link} href={docs} target="_blank" rel="noreferrer">
                Technical documents
              </a>
            )}
            <a className={styles.link} href={first.url} target="_blank" rel="noreferrer">
              View on DIBBS
            </a>
          </p>
        </div>
      </main>
    </SiteShell>
  );
}
