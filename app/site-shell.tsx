import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import styles from "./landing.module.css";
import { HeaderAuth } from "./header-auth";

const display = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-display",
  fallback: ["Avenir Next", "Segoe UI", "sans-serif"],
});

const text = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-text",
  fallback: ["Segoe UI", "sans-serif"],
});

// Header and footer shared by the homepage, NSN, category and guide pages.
export function SiteShell({ children }: { children: React.ReactNode }) {
  const year = new Date().getFullYear();
  return (
    <div className={`${styles.root} ${display.variable} ${text.variable}`}>
      <header className={styles.header}>
        <div className={`${styles.wrap} ${styles.headerInner}`}>
          <a href="/" aria-label="FedQuote">
            <img
              className={styles.logo}
              src="/logo.svg"
              alt="FedQuote"
              width={968}
              height={335}
            />
          </a>
          <HeaderAuth />
        </div>
      </header>

      {children}

      <footer className={`${styles.footer} ${styles.alt}`}>
        <div className={styles.wrap}>
          <div className={styles.footerTop}>
            <div className={styles.brandLockup}>
              <img src="/logo.svg" alt="" width={968} height={335} />
              <span>© {year} FedQuote</span>
            </div>
            <nav className={styles.footerNav} aria-label="Footer">
              <a href="/dashboard">Today's full list</a>
              <a href="/category">Categories</a>
              <a href="/guides">Guides</a>
              <a href="/tools/nsn-lookup">NSN lookup</a>
              <a href="/tools/cage-lookup">CAGE lookup</a>
              <a href="/pricing">Pricing</a>
              <a href="/privacy">Privacy</a>
              <a href="https://www.dibbs.bsm.dla.mil/RFQ/" target="_blank" rel="noreferrer">
                Official bid board
              </a>
            </nav>
          </div>
          <div className={styles.footerBottom}>
            <span>
              FedQuote is a separate website. It is not run by the government.
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
