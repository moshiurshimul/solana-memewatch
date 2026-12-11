"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, TrendingUp, TrendingDown } from "lucide-react";
import { formatPercent, formatUsd, getDeadTokensWidgetCopy } from "@/lib/portfolio";
import { usePortfolio } from "@/lib/portfolio-store";

/** Shared widget frame: animated border shell around a card body. */
function WidgetFrame({
  tone,
  delay,
  children,
}: {
  tone?: "default" | "risk" | "dead";
  delay?: string;
  children: ReactNode;
}) {
  return (
    <div
      className="widget-beam-shell"
      data-tone={tone}
      style={delay ? { animationDelay: delay } : undefined}
    >
      <div className="flex h-full flex-col justify-between gap-4 rounded-[calc(1.0625rem-1.5px)] bg-card p-5">
        {children}
      </div>
    </div>
  );
}

export function SummaryWidgets() {
  const { summary, isScanning, tokens, baseline, walletAddress } = usePortfolio();

  if (isScanning) {
    return (
      <section
        aria-label="Portfolio summary loading"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="rounded-2xl border border-border/70 bg-card p-5 space-y-4">
            <div className="calm-shimmer h-3.5 w-28 rounded-full" />
            <div className="calm-shimmer h-8 w-36 rounded-lg" />
            <div className="calm-shimmer h-4 w-24 rounded-full" />
            <div className="calm-shimmer h-9 w-full rounded-xl" />
          </div>
        ))}
      </section>
    );
  }

  const deadWidget = getDeadTokensWidgetCopy(tokens, baseline);
  const deadAlertTone =
    !walletAddress || deadWidget.tone === "neutral"
      ? "text-muted-foreground"
      : deadWidget.tone === "positive"
        ? "text-status-stable"
        : deadWidget.tone === "negative"
          ? "text-status-high-risk"
          : "text-muted-foreground";

  return (
    <section aria-label="Portfolio summary" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {/* 1. PORTFOLIO VALUE */}
      <WidgetFrame delay="0s">
        <div>
          <p className="text-xs font-semibold tracking-wider text-muted-foreground">
            PORTFOLIO VALUE
          </p>
          <p className="mt-2 font-display text-2xl font-semibold tracking-tight text-foreground tabular-nums">
            {formatUsd(summary.totalUsd)}
          </p>
          <p className="mt-1 text-sm font-semibold text-primary tabular-nums">
            {formatUsd(summary.memeUsd)}{" "}
            <span className="font-normal text-muted-foreground">in meme coins</span>
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            (meme line excludes SOL, stables, xStocks &amp; established coins)
          </p>
          {[
            { usd: summary.change1hUsd, pct: summary.change1hPct, label: "1h" },
            { usd: summary.change24hUsd, pct: summary.change24hPct, label: "24h" },
          ].map((change) => (
            <p
              key={change.label}
              className={`mt-2 text-xs font-medium tabular-nums ${
                change.usd > 0
                  ? "text-status-stable"
                  : change.usd < 0
                    ? "text-status-high-risk"
                    : "text-muted-foreground"
              }`}
            >
              {change.usd > 0 ? "+" : ""}
              {formatUsd(change.usd)} ({formatPercent(change.pct)}) in meme coins {change.label}
            </p>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <Link
            href="/profit"
            className="flex items-center justify-between rounded-xl bg-status-stable/10 px-3 py-2 text-xs font-medium text-status-stable ring-1 ring-status-stable/25 transition-colors hover:bg-status-stable/16 whitespace-nowrap"
          >
            <span className="flex items-center gap-1.5">
              <TrendingUp className="size-3.5" aria-hidden="true" />
              Gainers
            </span>
            <span className="font-semibold tabular-nums">{summary.gainersCount}</span>
          </Link>
          <Link
            href="/loss"
            className="flex items-center justify-between rounded-xl bg-status-high-risk/10 px-3 py-2 text-xs font-medium text-status-high-risk ring-1 ring-status-high-risk/25 transition-colors hover:bg-status-high-risk/16 whitespace-nowrap"
          >
            <span className="flex items-center gap-1.5">
              <TrendingDown className="size-3.5" aria-hidden="true" />
              Losers
            </span>
            <span className="font-semibold tabular-nums">{summary.losersCount}</span>
          </Link>
        </div>
      </WidgetFrame>

      {/* 2. MOST ACTIVE TOKENS */}
      <WidgetFrame delay="-2s">
        <div>
          <p className="text-xs font-semibold tracking-wider text-muted-foreground">
            MOST ACTIVE TOKENS
          </p>
          <p className="mt-2 font-display text-3xl font-semibold tracking-tight text-foreground tabular-nums">
            {summary.activeCount}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            Held tokens with steady recent trades, healthy volume, and usable liquidity.
          </p>
        </div>

        <Link
          href="/trading"
          className="inline-flex items-center justify-between rounded-xl bg-surface-inset px-3.5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-surface-elevated"
        >
          <span>View active tokens</span>
          <ArrowRight className="size-4 text-muted-foreground" aria-hidden="true" />
        </Link>
      </WidgetFrame>

      {/* 3. RISK ALERTS */}
      <WidgetFrame delay="-4s" tone={summary.riskAlertsCount > 0 ? "risk" : "default"}>
        <div>
          <p className="text-xs font-semibold tracking-wider text-status-risk">RISK ALERTS</p>
          <p className="mt-2 font-display text-3xl font-semibold tracking-tight text-foreground tabular-nums">
            {summary.riskAlertsCount}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            Distinct tokens showing a price fall with heavier selling, a liquidity decline, or
            fewer holders.
          </p>
        </div>

        <Link
          href="/monitor"
          className="inline-flex items-center justify-between rounded-xl bg-status-risk/12 px-3.5 py-2.5 text-sm font-medium text-status-risk ring-1 ring-status-risk/30 transition-colors hover:bg-status-risk/18"
        >
          <span>View risk tokens</span>
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </WidgetFrame>

      {/* 4. Dead Tokens */}
      <WidgetFrame tone="dead">
        <div>
          <p className="text-xs font-semibold tracking-wider text-muted-foreground">DEAD TOKENS</p>
          <p
            aria-label={`${deadWidget.count} dead tokens`}
            className="mt-2 font-display text-3xl font-semibold tracking-tight text-muted-foreground tabular-nums"
          >
            {deadWidget.count}{" "}
            <span className={`text-xs font-normal ${deadAlertTone}`}>
              {deadWidget.tone === "mixed" && walletAddress ? (
                <>
                  (
                  <span className="text-status-high-risk">
                    {deadWidget.newlyDeadCount} went quiet
                  </span>
                  ,{" "}
                  <span className="text-status-stable">
                    {deadWidget.revivedCount} back to life
                  </span>{" "}
                  last hour)
                </>
              ) : (
                `(${deadWidget.message})`
              )}
            </span>
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            Holdings with extremely low liquidity and negligible recent trading activity.
          </p>
        </div>

        <Link
          href="/inactive"
          className="inline-flex items-center justify-between rounded-xl bg-surface-inset px-3.5 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-surface-elevated hover:text-foreground"
        >
          <span>View dead tokens</span>
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </WidgetFrame>
    </section>
  );
}
