import { SiteShell } from "../site-shell";
import { AuthGate } from "../dashboard/auth-gate";
import styles from "../content.module.css";
import shell from "../landing.module.css";
import { Billing } from "./billing";

export const metadata = {
  title: "Your account",
  robots: { index: false, follow: false },
};

export default function AccountPage() {
  return (
    <SiteShell>
      <main className={`${styles.page} ${shell.alt}`}>
        <div className={shell.wrap}>
          <h1 className={styles.title}>Your account</h1>
          <p className={styles.lede}>Manage your profile and your FedQuote Pro subscription.</p>
          <AuthGate next="/account">
            <Billing />
          </AuthGate>
        </div>
      </main>
    </SiteShell>
  );
}
