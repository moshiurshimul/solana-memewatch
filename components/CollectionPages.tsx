"use client";

import { useMemo, useState } from "react";
import {
  getGainers,
  getLosers,
  isActiveToken,
  isDeadToken,
  isDustToken,
  type MonitoringStatus,
} from "@/lib/portfolio";
import { usePortfolio } from "@/lib/portfolio-store";
import { TokenCollectionPage } from "./TokenCollectionPage";

export function ActiveTokensPage() {
  const { tokens } = usePortfolio();
  const activeTokens = useMemo(
    () =>
      tokens
        .filter((token) => !isDustToken(token) && isActiveToken(token))
        .sort((a, b) => b.buys1h + b.sells1h - (a.buys1h + a.sells1h)),
    [tokens],
  );

  return (
    <TokenCollectionPage
      title="MOST ACTIVE TOKENS"
      description="Tokens in this wallet with ongoing recent trades, meaningful 1-hour trading activity, and usable pool liquidity, ordered by trade count."
      tokens={activeTokens}
      emptyMessage="No held tokens currently meet the active trading and liquidity criteria."
    />
  );
}

type MonitorFilter = "All Alerts" | MonitoringStatus;

const MONITOR_FILTERS: MonitorFilter[] = [
  "All Alerts",
  "High Risk",
  "Risk",
  "Caution",
  "Stable",
];

export function RiskAlertsPage() {
  const { tokens } = usePortfolio();
  const [filter, setFilter] = useState<MonitorFilter>("All Alerts");

  const liveTokens = useMemo(
    () => tokens.filter((token) => !isDustToken(token) && !isDeadToken(token)),
    [tokens],
  );

  const counts = useMemo(() => {
    const map: Record<MonitorFilter, number> = {
      "All Alerts": 0,
      "High Risk": 0,
      Risk: 0,
      Caution: 0,
      Stable: 0,
    };
    for (const token of liveTokens) {
      const status = token.monitoringStatus;
      map[status] += 1;
      if (status !== "Stable") map["All Alerts"] += 1;
    }
    return map;
  }, [liveTokens]);

  const filteredTokens = useMemo(() => {
    const order: Record<MonitoringStatus, number> = {
      "High Risk": 0,
      Risk: 1,
      Caution: 2,
      Stable: 3,
    };
    const list =
      filter === "All Alerts"
        ? liveTokens.filter((token) => token.monitoringStatus !== "Stable")
        : liveTokens.filter((token) => token.monitoringStatus === filter);
    return [...list].sort((a, b) => order[a.monitoringStatus] - order[b.monitoringStatus]);
  }, [liveTokens, filter]);

  const toolbar = (
    <div role="tablist" aria-label="Filter monitoring alerts" className="flex flex-wrap gap-2">
      {MONITOR_FILTERS.map((item) => {
        const active = filter === item;
        return (
          <button
            key={item}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => setFilter(item)}
            className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
              active
                ? "bg-surface-elevated text-foreground ring-1 ring-status-risk/50"
                : "bg-card text-muted-foreground ring-1 ring-border/70 hover:text-foreground"
            }`}
          >
            <span>{item}</span>
            <span className="text-xs opacity-75 tabular-nums">{counts[item]}</span>
          </button>
        );
      })}
    </div>
  );

  return (
    <TokenCollectionPage
      title="RISK ALERTS"
      description="Every active post-buy risk warning with plain-English evidence covering price and selling pressure, liquidity declines, and holder changes."
      tokens={filteredTokens}
      toolbar={toolbar}
      emptyMessage="No tokens match this monitoring status right now."
    />
  );
}

export function DeadTokensPage() {
  const { tokens } = usePortfolio();
  const deadTokens = useMemo(
    () =>
      tokens
        .filter((token) => !isDustToken(token) && isDeadToken(token))
        .sort((a, b) => b.liquidityUsd - a.liquidityUsd),
    [tokens],
  );

  return (
    <TokenCollectionPage
      title="Dead Tokens"
      description="Tokens showing both extremely low pool liquidity and negligible trading activity so they stay separated from your active holdings."
      tokens={deadTokens}
      emptyMessage="None of your tracked tokens currently appear inactive or dead."
    />
  );
}

export function GainersPage() {
  const { tokens } = usePortfolio();
  const gainers = useMemo(
    () => getGainers(tokens.filter((token) => !isDustToken(token))),
    [tokens],
  );

  return (
    <TokenCollectionPage
      title="Gainers"
      description="Tokens in this wallet trading higher over the past hour, shown alongside their post-buy liquidity and order-flow health."
      tokens={gainers}
      emptyMessage="No tokens in this wallet are up over the last hour."
    />
  );
}

export function LosersPage() {
  const { tokens } = usePortfolio();
  const losers = useMemo(
    () => getLosers(tokens.filter((token) => !isDustToken(token))),
    [tokens],
  );

  return (
    <TokenCollectionPage
      title="Losers"
      description="Tokens in this wallet trading lower over the past hour, paired with plain-English context on liquidity and selling pressure."
      tokens={losers}
      emptyMessage="No tokens in this wallet are down over the last hour."
    />
  );
}
