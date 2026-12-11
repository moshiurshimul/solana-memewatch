import type { Metadata } from "next";

export const SITE_NAME = "Solana MemeWatch";
export const SITE_SHORT_NAME = "MemeWatch";
export const SITE_TAGLINE = "Your Solana portfolio. Monitored beyond the buy.";
export const SITE_DESCRIPTION =
  "Read-only Solana meme coin portfolio monitor. Track 1-hour liquidity shifts, selling pressure, net holder flow, and recovering tokens in plain language — no wallet connection, no chart overload, and no financial advice.";

export const SITE_KEYWORDS = [
  "Solana MemeWatch",
  "Solana meme coin tracker",
  "Solana portfolio monitor",
  "post-buy crypto monitoring",
  "Solana liquidity alerts",
  "Solana order flow",
  "Solana holder flow",
  "meme coin risk monitor",
  "Solana wallet analyzer",
  "SPL meme coin radar",
];

export function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) {
    return explicit.replace(/\/+$/, "");
  }

  const vercelUrl =
    process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() || process.env.VERCEL_URL?.trim();
  if (vercelUrl) {
    const normalized = vercelUrl.startsWith("http") ? vercelUrl : `https://${vercelUrl}`;
    return normalized.replace(/\/+$/, "");
  }

  return "http://localhost:3000";
}

interface PageMetadataOptions {
  title: string;
  description: string;
  path: string;
  absoluteTitle?: boolean;
}

export function buildPageMetadata({
  title,
  description,
  path,
  absoluteTitle = false,
}: PageMetadataOptions): Metadata {
  const fullTitle = absoluteTitle ? title : `${title} | ${SITE_NAME}`;

  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: {
      canonical: path,
    },
    openGraph: {
      title: fullTitle,
      description,
      url: path,
      siteName: SITE_NAME,
      locale: "en_US",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
    },
  };
}
