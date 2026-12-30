import { guides } from "./content";
import { GuideCard } from "./card";
import { SiteShell } from "../site-shell";
import styles from "../content.module.css";
import shell from "../landing.module.css";

const title = "DIBBS guides";
const description =
  "Short guides to quoting on DLA's bid board: registering on DIBBS, CAGE codes, reading an NSN and how RFQs are awarded.";

export const metadata = {
  title,
  description,
  alternates: { canonical: "/guides" },
  openGraph: { title: `${title} | FedQuote`, description, url: "/guides", siteName: "FedQuote" },
};

export default function GuidesPage() {
  return (
    <SiteShell>
      <main className={`${styles.page} ${shell.alt}`}>
        <div className={shell.wrap}>
          <nav className={styles.crumbs} aria-label="Breadcrumb">
            <a href="/">FedQuote</a>
            <span>/</span>
            <span>Guides</span>
          </nav>
          <h1 className={styles.title}>DIBBS guides</h1>
          <p className={styles.lede}>{description}</p>
          <div className={`${styles.grid} ${styles.guideGrid}`}>
            {guides.map((guide) => (
              <GuideCard key={guide.slug} guide={guide} />
            ))}
          </div>
        </div>
      </main>
    </SiteShell>
  );
}
