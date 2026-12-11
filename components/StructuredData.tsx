import { SITE_DESCRIPTION, SITE_NAME, SITE_SHORT_NAME, SITE_TAGLINE, getSiteUrl } from "@/lib/seo";

/**
 * Emits Schema.org JSON-LD for Google Knowledge Graph & rich search results:
 * Organization, WebSite, and WebApplication entities describing Solana MemeWatch.
 */
export function StructuredData() {
  const siteUrl = getSiteUrl();

  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${siteUrl}/#organization`,
        name: SITE_NAME,
        alternateName: SITE_SHORT_NAME,
        url: siteUrl,
        description: SITE_DESCRIPTION,
        logo: {
          "@type": "ImageObject",
          "@id": `${siteUrl}/#logo`,
          url: `${siteUrl}/icon.svg`,
          contentUrl: `${siteUrl}/icon.svg`,
          caption: SITE_NAME,
        },
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: siteUrl,
        name: SITE_NAME,
        alternateName: SITE_SHORT_NAME,
        description: SITE_TAGLINE,
        inLanguage: "en-US",
        publisher: {
          "@id": `${siteUrl}/#organization`,
        },
      },
      {
        "@type": "WebApplication",
        "@id": `${siteUrl}/#application`,
        name: SITE_NAME,
        url: siteUrl,
        description: SITE_DESCRIPTION,
        applicationCategory: "FinanceApplication",
        operatingSystem: "Any",
        browserRequirements: "Requires JavaScript",
        inLanguage: "en-US",
        isAccessibleForFree: true,
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
        featureList: [
          "Read-only public Solana wallet tracking without wallet connection or signing",
          "1-hour liquidity flow monitoring and browser snapshot comparisons",
          "Multi-signal post-buy risk alerts (High Risk, Risk, Caution, Stable)",
          "1-hour Holder Flow (net buyers vs net sellers) and order-flow split",
          "Automatic filtering of SOL, stablecoins, xStocks, majors, and Dust holdings",
          "1-hour Dead token detection with automatic trade revival",
        ],
        publisher: {
          "@id": `${siteUrl}/#organization`,
        },
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }}
    />
  );
}
