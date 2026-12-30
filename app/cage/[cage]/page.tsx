import { cache } from "react";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { Search } from "lucide-react";
import { SiteShell } from "../../site-shell";
import { CategoryLabel } from "../../fsc";
import { ProLock } from "../../pro-lock";
import shell from "../../landing.module.css";
import content from "../../content.module.css";
import styles from "../../tools/tools.module.css";
import { cageIndex, companyName, isCage } from "../../../lib/cage";
import { todayEt } from "../../../lib/opportunities";
import { nsnSummaries } from "../../../lib/store";

// Built from the saved solicitations, refreshed at most hourly.
export const revalidate = 3600;
export async function generateStaticParams() {
  return [];
}

const titleCase = (value: string) =>
  value.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

const load = cache(async (cage: string) => {
  const record = (await cageIndex()).get(cage);
  if (!record) return null;
  const summaries = await nsnSummaries(
    record.approved.map((a) => a.nsn),
    todayEt(),
  );
  const items = record.approved
    .map((a) => ({ nsn: a.nsn, ...summaries.get(a.nsn) }))
    .sort((a, b) => (b.open ?? 0) - (a.open ?? 0) || a.nsn.localeCompare(b.nsn));
  const wonNsns = new Set(record.awards.map((a) => a.nsn)).size;
  return { ...record, items, wonNsns, open: items.reduce((n, i) => n + (i.open ?? 0), 0) };
});

type Props = { params: Promise<{ cage: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { cage } = await params;
  const data = isCage(cage) ? await load(cage) : null;
  if (!data) return { title: "CAGE code not found", robots: { index: false } };
  const who = data.name ? companyName(data.name) : `CAGE ${cage}`;
  const title = data.name ? `CAGE ${cage}: ${who}` : `CAGE code ${cage}`;
  const description = `${who} (CAGE ${cage}) on DLA's DIBBS: approved source for ${data.approved.length} NSN${
    data.approved.length === 1 ? "" : "s"
  } and ${data.awards.length} past award${data.awards.length === 1 ? "" : "s"} found in solicitations.`;
  return {
    title,
    description,
    alternates: { canonical: `/cage/${cage}` },
    openGraph: { title: `${title} | FedQuote`, description, url: `/cage/${cage}`, siteName: "FedQuote" },
  };
}

export default async function CagePage({ params }: Props) {
  const { cage } = await params;
  if (cage !== cage.toUpperCase()) permanentRedirect(`/cage/${cage.toUpperCase()}`);
  const data = isCage(cage) ? await load(cage) : null;
  if (!data) notFound();
  const who = data.name ? companyName(data.name) : null;

  const schema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: who ?? `CAGE ${cage}`,
    identifier: { "@type": "PropertyValue", propertyID: "CAGE", value: cage },
  };

  return (
    <SiteShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }}
      />
      <section className={styles.hero}>
        <div className={shell.wrap}>
          <nav className={content.crumbs} aria-label="Breadcrumb">
            <a href="/">FedQuote</a>
            <span>/</span>
            <a href="/tools/cage-lookup">CAGE lookup</a>
            <span>/</span>
            <span>{cage}</span>
          </nav>
          <span className={styles.eyebrow}>CAGE {cage}</span>
          <h1 className={content.title}>{who ?? `CAGE code ${cage}`}</h1>
          <p className={content.lede}>
            {who ?? "This supplier"} appears in DLA solicitations on DIBBS
            {data.approved.length > 0
              ? ` as an approved source for ${data.approved.length} NSN${data.approved.length === 1 ? "" : "s"}`
              : ""}
            {data.awards.length > 0
              ? `${data.approved.length > 0 ? " and" : ""} as the winner of ${data.awards.length} past award${data.awards.length === 1 ? "" : "s"}`
              : ""}
            .
          </p>
        </div>
      </section>

      <main className={`${styles.body} ${shell.alt}`}>
        <div className={shell.wrap}>
          <div className={styles.stats}>
            <div className={styles.stat}>
              <strong>{data.approved.length}</strong>
              <span>NSNs as an approved source</span>
            </div>
            <div className={styles.stat}>
              <strong>{data.open}</strong>
              <span>Open requests on those NSNs</span>
            </div>
            <div className={styles.stat}>
              <strong>{data.awards.length}</strong>
              <span>Past awards found</span>
            </div>
            <div className={styles.stat}>
              <strong>{data.wonNsns}</strong>
              <span>Different NSNs won</span>
            </div>
          </div>

          {data.items.length > 0 && (
            <section className={styles.panel}>
              <div className={styles.panelHead}>
                <h2>Approved source for</h2>
                <span>Items DLA&apos;s solicitations list {who ?? "this CAGE"} as a source for</span>
              </div>
              <div className={styles.tableScroll}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th>NSN</th>
                      <th>Category</th>
                      <th className={styles.num}>Open RFQs</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.items.map((item) => (
                      <tr key={item.nsn}>
                        <td>
                          {item.title ? (
                            <a href={`/nsn/${item.nsn}`}>{titleCase(item.title)}</a>
                          ) : (
                            "Not on DIBBS right now"
                          )}
                        </td>
                        <td className={styles.mono}>{item.nsn}</td>
                        <td>{item.fsc ? <CategoryLabel fsc={item.fsc} /> : "–"}</td>
                        <td className={styles.num}>{item.open ?? 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          <h2 className={styles.sectionTitle}>Part numbers and award history</h2>
          <ProLock
            title={[
              data.approved.length ? plural(data.approved.length, "approved part number") : "",
              data.awards.length ? plural(data.awards.length, "past award") : "",
            ]
              .filter(Boolean)
              .join(" and ")}
            text={
              data.awards.length
                ? `See the part numbers DLA accepts from ${who ?? "this supplier"} and every award it won, with unit prices, quantities and dates.`
                : `See the part numbers DLA accepts from ${who ?? "this supplier"} for each NSN, plus past award prices on every item.`
            }
            columns={5}
          />

          <div className={styles.actions} style={{ marginTop: 32 }}>
            <a className={styles.secondary} href="/tools/cage-lookup">
              <Search size={15} aria-hidden="true" /> Look up another CAGE code
            </a>
            <a className={styles.secondary} href="/tools/nsn-lookup">
              <Search size={15} aria-hidden="true" /> NSN lookup
            </a>
          </div>
        </div>
      </main>
    </SiteShell>
  );
}
