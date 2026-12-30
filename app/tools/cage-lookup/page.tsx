import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ArrowUpRight, Search } from "lucide-react";
import { SiteShell } from "../../site-shell";
import shell from "../../landing.module.css";
import content from "../../content.module.css";
import styles from "../tools.module.css";
import { Faq } from "../faq";
import { cageIndex, companyName, isCage } from "../../../lib/cage";

type Props = { searchParams: Promise<{ cage?: string }> };

const title = "CAGE Code Lookup: DLA Suppliers and Their NSNs";
const description =
  "Free CAGE code lookup. Enter a CAGE code to see the company, the NSNs DLA accepts it as an approved source for, and how many DIBBS awards it has won.";

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const query = (await searchParams).cage;
  return {
    title,
    description,
    alternates: { canonical: "/tools/cage-lookup" },
    robots: query ? { index: false, follow: true } : undefined,
    openGraph: { title: `${title} | FedQuote`, description, url: "/tools/cage-lookup", siteName: "FedQuote" },
  };
}

const faq = [
  {
    q: "What is a CAGE code?",
    a: "A Commercial and Government Entity code is a five-character ID the Defense Logistics Agency assigns to every company that does business with the US government, such as 1ABC2. Solicitations use it to name approved manufacturers and past award winners.",
  },
  {
    q: "How do I get a CAGE code?",
    a: "US companies get one automatically when they register in SAM.gov. Companies outside the US request an NCAGE code from their country's codification bureau first.",
  },
  {
    q: "What does approved source mean?",
    a: "DLA solicitations list the manufacturers and part numbers it will accept for an NSN. If your CAGE code isn't on that list, you usually need to quote one of the listed parts or get your own part approved.",
  },
  {
    q: "Where does this data come from?",
    a: "From the solicitation PDFs DLA posts on DIBBS. Each one names the approved sources for the item and its procurement history, including the CAGE codes of past winners.",
  },
];

export default async function CageLookupPage({ searchParams }: Props) {
  const query = ((await searchParams).cage || "").trim().toUpperCase();
  const index = await cageIndex();
  if (query && isCage(query) && index.has(query)) redirect(`/cage/${query}`);

  const companies = [...index.values()]
    .filter((c) => c.name && c.approved.length > 0)
    .sort((a, b) => b.approved.length - a.approved.length || b.awards.length - a.awards.length)
    .slice(0, 40);

  return (
    <SiteShell>
      <section className={styles.hero}>
        <div className={shell.wrap}>
          <span className={styles.eyebrow}>Free tool</span>
          <h1 className={content.title}>CAGE code lookup</h1>
          <p className={content.lede}>
            See which NSNs a supplier is an approved source for and how often it wins on DIBBS.
          </p>
          <form className={styles.search} action="/tools/cage-lookup" method="get" role="search">
            <input
              name="cage"
              defaultValue={query}
              placeholder="e.g. 1ABC2"
              aria-label="CAGE code"
              maxLength={5}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
            />
            <button type="submit">
              <Search size={18} aria-hidden="true" /> Look up
            </button>
          </form>
          <p className={styles.hint}>
            Five letters and numbers. Have a stock number instead? Try the{" "}
            <a href="/tools/nsn-lookup">NSN lookup</a>.
          </p>
        </div>
      </section>

      <main className={`${styles.body} ${shell.alt}`}>
        <div className={shell.wrap}>
          {query && !isCage(query) && (
            <p className={styles.error} role="alert">
              &ldquo;{query}&rdquo; isn&apos;t a CAGE code. CAGE codes have five letters and numbers, like 1ABC2.
            </p>
          )}
          {query && isCage(query) && (
            <section className={styles.panel}>
              <div className={styles.panelHead}>
                <h2>CAGE {query}</h2>
              </div>
              <p className={styles.empty}>
                This CAGE code isn&apos;t named as an approved source or past winner in any DIBBS
                solicitation we&apos;ve read yet. We add more every day.
              </p>
              <div className={styles.actions}>
                <a
                  className={styles.secondary}
                  href={`https://cage.dla.mil/Search/Results?q=${encodeURIComponent(query)}&page=1`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Check DLA&apos;s official CAGE search <ArrowUpRight size={15} aria-hidden="true" />
                </a>
              </div>
            </section>
          )}

          {companies.length > 0 && (
            <>
              <h2 className={styles.sectionTitle}>Suppliers named most often on DIBBS</h2>
              <section className={styles.panel}>
                <div className={styles.tableScroll}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>Company</th>
                        <th>CAGE</th>
                        <th className={styles.num}>Approved NSNs</th>
                        <th className={styles.num}>Awards</th>
                      </tr>
                    </thead>
                    <tbody>
                      {companies.map((c) => (
                        <tr key={c.cage}>
                          <td>
                            <a href={`/cage/${c.cage}`}>{companyName(c.name!)}</a>
                          </td>
                          <td className={styles.mono}>{c.cage}</td>
                          <td className={styles.num}>{c.approved.length}</td>
                          <td className={styles.num}>{c.awards.length}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}

          <h2 className={styles.sectionTitle}>Questions about CAGE codes</h2>
          <Faq items={faq} />
        </div>
      </main>
    </SiteShell>
  );
}
