import type { Metadata } from "next";
import { ArrowRight, Lock, Search } from "lucide-react";
import { SiteShell } from "../../site-shell";
import { CategoryLabel, supplyGroup } from "../../fsc";
import { RfqList } from "../../rfq-list";
import shell from "../../landing.module.css";
import content from "../../content.module.css";
import styles from "../tools.module.css";
import { Faq } from "../faq";
import { parseNsn } from "../../../lib/nsn";
import { todayEt } from "../../../lib/opportunities";
import type { PartInfo } from "../../../lib/parts";
import { loadNsnRows, loadPart, sampleNsns } from "../../../lib/store";

type Props = { searchParams: Promise<{ nsn?: string }> };

const title = "NSN Lookup: Decode Any National Stock Number";
const description =
  "Free NSN lookup. Enter a National Stock Number to see its supply class, the country that assigned it, its NIIN and any open DLA requests for quotes on DIBBS.";

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const query = (await searchParams).nsn;
  const parsed = query ? parseNsn(query) : null;
  return {
    title: parsed ? `NSN ${parsed.nsn} lookup` : title,
    description,
    alternates: { canonical: "/tools/nsn-lookup" },
    // Result pages repeat the tool; the NSN pages themselves are indexed.
    robots: query ? { index: false, follow: true } : undefined,
    openGraph: { title: `${title} | FedQuote`, description, url: "/tools/nsn-lookup", siteName: "FedQuote" },
  };
}

const faq = [
  {
    q: "What is an NSN?",
    a: "A National Stock Number is the 13-digit number the US government and NATO use to identify a supply item, such as 5310-01-628-0025. Every item DLA buys on DIBBS has one.",
  },
  {
    q: "How do you read an NSN?",
    a: "The first four digits are the federal supply class (FSC), which says what kind of item it is. The next two are the country that assigned the number: 00 and 01 mean the United States. The last seven are the item's serial number. The last nine digits together are called the NIIN.",
  },
  {
    q: "What is a NIIN?",
    a: "The National Item Identification Number is the last nine digits of the NSN: the country code plus the serial number. It identifies the item on its own, without the supply class.",
  },
  {
    q: "Where can I bid on an NSN?",
    a: "DLA posts requests for quotes on DIBBS, its bid board. FedQuote lists every request in plain English, so you can see what is open for an NSN, the quantity and the deadline.",
  },
];

export default async function NsnLookupPage({ searchParams }: Props) {
  const query = ((await searchParams).nsn || "").trim();
  const parsed = query ? parseNsn(query) : null;
  const today = todayEt();
  const [rows, saved, examples] = await Promise.all([
    parsed ? loadNsnRows(parsed.nsn) : Promise.resolve([]),
    parsed ? loadPart(parsed.nsn) : Promise.resolve(null),
    sampleNsns(today),
  ]);
  rows.sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999"));
  const open = rows.filter((r) => !r.due || r.due >= today);
  const part = (saved?.data ?? null) as PartInfo | null;
  const awards = part?.awards?.length ?? 0;
  const sources = part?.sources?.length ?? 0;
  const group = parsed ? supplyGroup(parsed.fsc) : null;

  return (
    <SiteShell>
      <section className={styles.hero}>
        <div className={shell.wrap}>
          <span className={styles.eyebrow}>Free tool</span>
          <h1 className={content.title}>NSN lookup</h1>
          <p className={content.lede}>
            Enter a National Stock Number to decode it and see what DLA is buying under it on DIBBS.
          </p>
          <form className={styles.search} action="/tools/nsn-lookup" method="get" role="search">
            <input
              name="nsn"
              defaultValue={query}
              placeholder="5310-01-628-0025"
              aria-label="National Stock Number"
              inputMode="numeric"
              autoComplete="off"
              spellCheck={false}
            />
            <button type="submit">
              <Search size={18} aria-hidden="true" /> Look up
            </button>
          </form>
          <p className={styles.hint}>
            13 digits, with or without dashes. Looking for a supplier instead? Try the{" "}
            <a href="/tools/cage-lookup">CAGE code lookup</a>.
          </p>
        </div>
      </section>

      <main className={`${styles.body} ${shell.alt}`}>
        <div className={shell.wrap}>
          {query && !parsed && (
            <p className={styles.error} role="alert">
              &ldquo;{query}&rdquo; isn&apos;t an NSN. An NSN has 13 digits, like 5310-01-628-0025.
            </p>
          )}

          {parsed && group && (
            <>
              <section className={styles.panel}>
                <div className={styles.panelHead}>
                  <h2>NSN {parsed.nsn}</h2>
                  <span>NIIN {parsed.niin}</span>
                </div>
                <div className={styles.segments}>
                  <div className={`${styles.segment} ${styles.fsc}`}>
                    <code>{parsed.fsc}</code>
                    <strong>Supply class</strong>
                    <span>
                      Group {parsed.group}: {group.label}
                    </span>
                  </div>
                  <div className={`${styles.segment} ${styles.ncb}`}>
                    <code>{parsed.ncb}</code>
                    <strong>Country</strong>
                    <span>{parsed.country ?? `NATO country code ${parsed.ncb}`}</span>
                  </div>
                  <div className={`${styles.segment} ${styles.serial}`}>
                    <code>{parsed.niin.slice(3)}</code>
                    <strong>Item number</strong>
                    <span>Unique to this item within its country code</span>
                  </div>
                </div>
              </section>

              <section className={styles.panel}>
                <div className={styles.panelHead}>
                  <h2>{rows.length ? rows[0].title : "On DIBBS"}</h2>
                  {rows.length > 0 && <CategoryLabel fsc={rows[0].fsc} />}
                </div>
                {rows.length ? (
                  <>
                    <div className={styles.stats}>
                      <div className={styles.stat}>
                        <strong>{open.length}</strong>
                        <span>Open requests for quotes</span>
                      </div>
                      <div className={styles.stat}>
                        <strong>{rows.length}</strong>
                        <span>Requests on record</span>
                      </div>
                      <div className={`${styles.stat} ${styles.statLocked}`}>
                        <strong>
                          {awards} <Lock size={16} aria-hidden="true" />
                        </strong>
                        <span>Past awards with prices</span>
                      </div>
                      <div className={`${styles.stat} ${styles.statLocked}`}>
                        <strong>
                          {sources} <Lock size={16} aria-hidden="true" />
                        </strong>
                        <span>Approved sources</span>
                      </div>
                    </div>
                    <RfqList rows={(open.length ? open : rows).slice(0, 5)} total={rows.length} showCategory={false} />
                    <div className={styles.actions}>
                      <a className={styles.primary} href={`/nsn/${parsed.nsn}`}>
                        Open the NSN page <ArrowRight size={16} aria-hidden="true" />
                      </a>
                      {(awards > 0 || sources > 0) && (
                        <a className={styles.secondary} href="/pricing">
                          <Lock size={15} aria-hidden="true" /> See award prices and sources with Pro
                        </a>
                      )}
                    </div>
                  </>
                ) : (
                  <p className={styles.empty}>
                    DLA hasn&apos;t posted a request for this NSN since we started tracking DIBBS. New
                    requests appear every business day, so check back, or browse{" "}
                    <a className={content.link} href="/category">
                      today&apos;s requests by category
                    </a>
                    .
                  </p>
                )}
              </section>
            </>
          )}

          {examples.length > 0 && (
            <>
              <h2 className={styles.sectionTitle}>NSNs with open requests right now</h2>
              <div className={styles.chips}>
                {examples.map((e) => (
                  <a key={e.nsn} className={styles.chip} href={`/nsn/${e.nsn}`}>
                    <code>{e.nsn}</code>
                    <span>{e.title}</span>
                  </a>
                ))}
              </div>
            </>
          )}

          <h2 className={styles.sectionTitle}>Questions about NSNs</h2>
          <Faq items={faq} />
        </div>
      </main>
    </SiteShell>
  );
}
