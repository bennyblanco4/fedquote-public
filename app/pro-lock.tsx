import { Lock } from "lucide-react";

// Stands in for Pro-only rows on public pages. The rows behind the blur are
// grey placeholders, so the real data never reaches the HTML.
export function ProLock({
  title,
  text,
  columns,
  rows = 5,
}: {
  title: string;
  text: string;
  columns: number;
  rows?: number;
}) {
  return (
    <section className="results card pro-lock" aria-label={title}>
      <div className="pro-lock-rows" aria-hidden="true">
        {Array.from({ length: rows }, (_, row) => (
          <div className="pro-lock-row" key={row}>
            {Array.from({ length: columns }, (_, col) => (
              <span key={col} style={{ width: `${40 + ((row * 7 + col * 13) % 50)}%` }} />
            ))}
          </div>
        ))}
      </div>
      <div className="pro-lock-cta">
        <Lock size={18} aria-hidden="true" />
        <strong>{title}</strong>
        <p>{text}</p>
        <a className="button primary" href="/pricing">
          Start 7-day free trial
        </a>
        <a className="pro-lock-signin" href="/dashboard">
          Already on Pro? Open the dashboard
        </a>
      </div>
    </section>
  );
}
