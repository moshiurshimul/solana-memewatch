import type { Metadata } from "next";
import { DeadTokensPage } from "@/components/CollectionPages";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Dead Tokens",
  description:
    "Held Solana meme tokens with no indexed pool or under $2,000 liquidity and zero 1-hour trading activity.",
  path: "/inactive",
});

export default function Page() {
  return <DeadTokensPage />;
}
