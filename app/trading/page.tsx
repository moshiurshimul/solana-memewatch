import type { Metadata } from "next";
import { ActiveTokensPage } from "@/components/CollectionPages";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Most Active Tokens",
  description:
    "Held Solana meme tokens with ongoing 1-hour trading activity, order flow, and usable pool liquidity.",
  path: "/trading",
});

export default function Page() {
  return <ActiveTokensPage />;
}
