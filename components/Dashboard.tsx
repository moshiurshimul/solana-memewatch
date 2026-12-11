"use client";

import { useMemo, useState } from "react";
import {
  STATUS_PRIORITY,
  TOKEN_PAGE_SIZE,
  getCardVisualState,
  getNextVisibleCount,
  getPagedTokens,
  isDustToken,
  type CardVisualState,
} from "@/lib/portfolio";
import { usePortfolio } from "@/lib/portfolio-store";
import { WalletInputBar } from "@/components/WalletInputBar";
import { SummaryWidgets } from "@/components/SummaryWidgets";
import { SinceLastVisit } from "@/components/SinceLastVisit";
import { TokenCard } from "@/components/TokenCard";
import { DustTokenRow } from "@/components/DustTokenRow";
import { TokenGridSkeleton } from "@/components/TokenGridSkeleton";

type StatusFilter = "All" | CardVisualState | "Dust";

const STATUS_FILTERS: StatusFilter[] = ["All", ...STATUS_PRIORITY, "Dust"];

export function Dashboard() {
  const { tokens, solPriceUsd, isScanning, scanNonce, hasLoaded, walletAddress, truncated } =
    usePortfolio();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");
  const listKey = `${scanNonce}-${statusFilter}`;
  const [paging, setPaging] = useState({ key: listKey, count: TOKEN_PAGE_SIZE });
  // A new filter or wallet scan starts again from the first page.
  const visibleCount = paging.key === listKey ? paging.count : TOKEN_PAGE_SIZE;

  const { monitoredTokens, dustTokens } = useMemo(() => {
    const monitored: typeof tokens = [];
    const dust: typeof tokens = [];
    for (const token of tokens) {
      if (isDustToken(token)) dust.push(token);
      else monitored.push(token);
    }
    return { monitoredTokens: monitored, dustTokens: dust };
  }, [tokens]);

  // Group non-dust tokens once by status; All excludes Dust.
  const tokensByState = useMemo(() => {
    const groups: Record<CardVisualState, typeof tokens> = {
      "High Risk": [],
      Risk: [],
      Caution: [],
      Stable: [],
      Dead: [],
    };
    for (const token of monitoredTokens) groups[getCardVisualState(token)].push(token);
    return groups;
  }, [monitoredTokens]);

  const visibleTokens = useMemo(
    () =>
      statusFilter === "All"
        ? STATUS_PRIORITY.flatMap((state) => tokensByState[state])
        : statusFilter === "Dust"
          ? dustTokens
          : tokensByState[statusFilter],
    [tokensByState, dustTokens, statusFilter],
  );
  const countFor = (filter: StatusFilter) =>
    filter === "All"
      ? monitoredTokens.length
      : filter === "Dust"
        ? dustTokens.length
        : tokensByState[filter].length;

  return (
    <main className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6 sm:py-10">
      <header className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
          Post-Buy Portfolio Radar
        </p>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Your Solana portfolio. Monitored beyond the buy.
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          Spot 1-hour liquidity drops, heavier selling, shifting holder flow, and recovering meme
          coins in plain language — no chart overload and no buy or sell advice.
        </p>
      </header>

      {/* 1. Wallet address input */}
      <WalletInputBar />

      {/* 2. Four summary widgets */}
      <SummaryWidgets />

      {/* 3. Since Your Last Visit */}
      <SinceLastVisit />

      {/* 4. Post-Buy Monitor */}
      <section aria-labelledby="post-buy-monitor-heading" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2
              id="post-buy-monitor-heading"
              className="font-display text-2xl font-semibold text-foreground"
            >
              Post-Buy Monitor
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              See whether conditions around each token are steady, shifting, or deteriorating.
            </p>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Filter tokens by monitoring status"
          className="flex flex-wrap gap-2"
        >
          {STATUS_FILTERS.map((filter) => {
            const active = statusFilter === filter;
            return (
              <button
                key={filter}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setStatusFilter(filter);
                  setPaging({ key: `${scanNonce}-${filter}`, count: TOKEN_PAGE_SIZE });
                }}
                className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-surface-elevated text-foreground ring-1 ring-primary/50"
                    : "bg-card text-muted-foreground ring-1 ring-border/70 hover:text-foreground"
                }`}
              >
                <span>{filter}</span>
                <span className="text-xs opacity-75 tabular-nums">{countFor(filter)}</span>
              </button>
            );
          })}
        </div>

        {isScanning || !hasLoaded ? (
          <TokenGridSkeleton count={6} />
        ) : !walletAddress ? (
          <div className="rounded-2xl border border-border/80 bg-card p-8 text-center text-sm text-muted-foreground">
            Paste a public Solana wallet address above to load your meme coin holdings.
          </div>
        ) : tokens.length === 0 ? (
          <div className="rounded-2xl border border-border/80 bg-card p-8 text-center text-sm text-muted-foreground">
            No meme coin holdings were found in this wallet. SOL, stablecoins and xStocks are not
            monitored here.
          </div>
        ) : (
          <>
            {truncated && statusFilter !== "Dust" && (
              <p className="text-xs text-muted-foreground">
                Large wallet: only the 20 largest meme holdings are monitored to protect API
                credits.
              </p>
            )}
            {visibleTokens.length === 0 ? (
              <div className="rounded-2xl border border-border/80 bg-card p-8 text-center text-sm text-muted-foreground">
                {statusFilter === "Dust"
                  ? "No dust tokens (balance of 1 or less) were found in this wallet."
                  : "No tokens match this monitoring status right now."}
              </div>
            ) : statusFilter === "Dust" ? (
              <div
                key={listKey}
                className="divide-y divide-border/70 overflow-hidden rounded-lg border border-border/75 bg-card/85"
              >
                {getPagedTokens(visibleTokens, visibleCount).map((token) => (
                  <DustTokenRow key={token.id} token={token} />
                ))}
              </div>
            ) : (
              <div key={listKey} className="grid grid-cols-1 gap-7">
                {getPagedTokens(visibleTokens, visibleCount).map((token) => (
                  <TokenCard key={token.id} token={token} solPriceUsd={solPriceUsd} />
                ))}
              </div>
            )}
            {visibleTokens.length > visibleCount && (
              <div className="flex flex-col items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    setPaging({
                      key: listKey,
                      count: getNextVisibleCount(visibleCount, visibleTokens.length),
                    })
                  }
                  className="inline-flex h-11 items-center justify-center rounded-full bg-surface-elevated px-6 text-sm font-semibold text-foreground ring-1 ring-primary/50 transition-colors hover:bg-card"
                >
                  Load more
                </button>
                <p className="text-xs text-muted-foreground tabular-nums">
                  Showing {visibleCount} of {visibleTokens.length}
                </p>
              </div>
            )}
          </>
        )}
      </section>
    </main>
  );
}
