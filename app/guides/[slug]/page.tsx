import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { guides } from "../content";
import { GuideCard } from "../card";
import { SiteShell } from "../../site-shell";
import styles from "../../content.module.css";
import shell from "../../landing.module.css";

export const dynamicParams = false;
export function generateStaticParams() {
  return guides.map((guide) => ({ slug: guide.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const guide = guides.find((g) => g.slug === slug);
  if (!guide) return {};
  return {
    title: guide.title,
    description: guide.description,
    alternates: { canonical: `/guides/${guide.slug}` },
    openGraph: {
      type: "article",
      title: `${guide.title} | FedQuote`,
      description: guide.description,
      url: `/guides/${guide.slug}`,
      siteName: "FedQuote",
      images: [{ url: guide.image, width: 1152, height: 864, alt: guide.imageAlt }],
    },
  };
}

export default async function GuidePage({ params }: Props) {
  const { slug } = await params;
  const guide = guides.find((g) => g.slug === slug);
  if (!guide) notFound();
  const schema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: guide.title,
    description: guide.description,
    url: `https://fedquote.com/guides/${guide.slug}`,
    image: `https://fedquote.com${guide.image}`,
    publisher: { "@id": "https://fedquote.com/#organization" },
    inLanguage: "en",
  };
  const others = guides.filter((g) => g.slug !== guide.slug);

  return (
    <SiteShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }}
      />
      <main className={`${styles.page} ${shell.alt}`}>
        <div className={shell.wrap}>
          <nav className={styles.crumbs} aria-label="Breadcrumb">
            <a href="/">FedQuote</a>
            <span>/</span>
            <a href="/guides">Guides</a>
          </nav>
          <h1 className={styles.title}>{guide.title}</h1>
          <img className={styles.hero} src={guide.image} alt={guide.imageAlt} />
          <article className={styles.prose}>{guide.body}</article>
          <aside className={styles.sources}>
            <strong>Sources</strong>
            <ul>
              {guide.sources.map((source) => (
                <li key={source.url}>
                  <a href={source.url} target="_blank" rel="noreferrer">
                    {source.label}
                  </a>
                </li>
              ))}
            </ul>
          </aside>
          <section className={styles.section}>
            <h2>More guides</h2>
            <div className={`${styles.grid} ${styles.guideGrid}`}>
              {others.map((g) => (
                <GuideCard key={g.slug} guide={g} showDescription={false} />
              ))}
            </div>
          </section>
        </div>
      </main>
    </SiteShell>
  );
}
