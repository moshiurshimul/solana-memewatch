import type { Metadata } from "next";
import { RiskAlertsPage } from "@/components/CollectionPages";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Risk Alerts",
  description:
    "Review High Risk, Risk, Caution, and Stable post-buy alerts across your Solana meme coin holdings in plain English.",
  path: "/monitor",
});

export default function Page() {
  return <RiskAlertsPage />;
}
