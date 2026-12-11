import type { Metadata } from "next";
import { LosersPage } from "@/components/CollectionPages";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Losers",
  description:
    "Solana meme tokens in your wallet trading lower over the last hour with plain-English liquidity and sell-pressure context.",
  path: "/loss",
});

export default function Page() {
  return <LosersPage />;
}
