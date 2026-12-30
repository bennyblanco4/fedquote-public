import { AuthGate, ProGate } from "./auth-gate";

const title = "Today's DIBBS RFQs";
const description =
  "Every DLA request for quotes posted on DIBBS today. Search by part name, NSN or solicitation number and filter by category, set-aside, award method and deadline.";

export const metadata = {
  title,
  description,
  alternates: { canonical: "/dashboard" },
  robots: { index: false, follow: true },
  openGraph: {
    title: `${title} | FedQuote`,
    description,
    url: "/dashboard",
    siteName: "FedQuote",
    images: [{ url: "/icon.png", width: 512, height: 512, alt: "FedQuote" }],
  },
  twitter: {
    card: "summary",
    title: `${title} | FedQuote`,
    description,
    images: ["/icon.png"],
  },
};

const dashboardSchema = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  "@id": "https://fedquote.com/dashboard#webpage",
  url: "https://fedquote.com/dashboard",
  name: "Today's DIBBS RFQs | FedQuote",
  description,
  isPartOf: { "@id": "https://fedquote.com/#website" },
  inLanguage: "en",
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(dashboardSchema).replace(/</g, "\\u003c"),
        }}
      />
      <AuthGate>
        <ProGate>{children}</ProGate>
      </AuthGate>
    </>
  );
}
