import { SiteShell } from "../site-shell";
import styles from "../content.module.css";
import shell from "../landing.module.css";
import { StartTrial } from "./start-trial";

const title = "Pricing";
const description =
  "FedQuote is free for today's DIBBS RFQs. Pro is $49 a month with a 7-day free trial.";

export const metadata = {
  title,
  description,
  alternates: { canonical: "/pricing" },
  openGraph: { title: `${title} | FedQuote`, description, url: "/pricing", siteName: "FedQuote" },
};

export default function PricingPage() {
  return (
    <SiteShell>
      <main className={`${styles.page} ${shell.alt}`}>
        <div className={shell.wrap}>
          <nav className={styles.crumbs} aria-label="Breadcrumb">
            <a href="/">FedQuote</a>
            <span>/</span>
            <span>Pricing</span>
          </nav>
          <h1 className={styles.title}>Pricing</h1>
          <p className={styles.lede}>
            Browse DIBBS for free. Pro is for shops that quote every week.
          </p>

          <div className={styles.plans}>
            <section className={styles.plan}>
              <h2>Free</h2>
              <p className={styles.planPrice}>
                $0 <span>forever</span>
              </p>
              <ul>
                <li>Today&apos;s highlights on the homepage</li>
                <li>The first 10 RFQs in each category</li>
                <li>NSN pages with open RFQs and deadlines</li>
                <li>DIBBS guides</li>
              </ul>
              <a className={styles.planButtonAlt} href="/category">
                Browse categories
              </a>
            </section>

            <section className={`${styles.plan} ${styles.planPro}`}>
              <h2>Pro</h2>
              <p className={styles.planPrice}>
                $49 <span>a month</span>
              </p>
              <ul>
                <li>Unlimited DIBBS navigation</li>
              </ul>
              <StartTrial />
              <p className={styles.planTerms}>
                $0 today. A card is required. After 7 days your card is charged $49 and
                then every month until you cancel. Cancel anytime before the trial ends
                from your account page and you won&apos;t be charged.
              </p>
            </section>
          </div>
        </div>
      </main>
    </SiteShell>
  );
}
