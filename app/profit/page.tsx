import type { Metadata } from "next";
import { GainersPage } from "@/components/CollectionPages";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Gainers",
  description:
    "Solana meme tokens in your wallet showing positive 1-hour price performance alongside liquidity and holder flow health.",
  path: "/profit",
});

export default function Page() {
  return <GainersPage />;
}
