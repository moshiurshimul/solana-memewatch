"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { TokenHolding } from "@/lib/portfolio";
import { usePortfolio } from "@/lib/portfolio-store";
import { TokenCard } from "./TokenCard";
import { TokenGridSkeleton } from "./TokenGridSkeleton";

interface TokenCollectionPageProps {
  title: string;
  description: string;
  tokens: TokenHolding[];
  emptyMessage: string;
  toolbar?: ReactNode;
}

export function TokenCollectionPage({
  title,
  description,
  tokens,
  emptyMessage,
  toolbar,
}: TokenCollectionPageProps) {
  const { solPriceUsd, isScanning, scanNonce, hasLoaded, walletAddress } = usePortfolio();

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <div className="space-y-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to Dashboard
        </Link>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground">
              {title}
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground sm:text-base">
              {description}
            </p>
          </div>
          <span className="rounded-full border border-border/80 bg-card px-3.5 py-1.5 text-sm font-medium text-foreground tabular-nums">
            {tokens.length} {tokens.length === 1 ? "token" : "tokens"}
          </span>
        </div>
      </div>

      {toolbar}

      {isScanning || !hasLoaded ? (
        <TokenGridSkeleton count={4} />
      ) : !walletAddress ? (
        <div className="rounded-2xl border border-border/80 bg-card p-8 text-center text-sm text-muted-foreground">
          Load a wallet on the dashboard to see these holdings.
        </div>
      ) : tokens.length === 0 ? (
        <div className="rounded-2xl border border-border/80 bg-card p-8 text-center text-sm text-muted-foreground">
          {emptyMessage}
        </div>
      ) : (
        <div key={scanNonce} className="grid grid-cols-1 gap-7">
          {tokens.map((token) => (
            <TokenCard key={token.id} token={token} solPriceUsd={solPriceUsd} />
          ))}
        </div>
      )}
    </main>
  );
}
