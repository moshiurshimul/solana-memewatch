import type { Metadata } from "next";
import { Dashboard } from "@/components/Dashboard";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Solana MemeWatch — Portfolio Dashboard",
  description:
    "Monitor Solana meme coin holdings beyond the buy with 1-hour liquidity shifts, selling pressure alerts, holder flow, and plain-English insights.",
  path: "/",
  absoluteTitle: true,
});

export default function HomePage() {
  return <Dashboard />;
}
