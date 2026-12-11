"use client";

import { useState, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Check,
  Copy,
  Droplet,
  TrendingDown,
  TrendingUp,
  TriangleAlert,
  Users,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { GeckoTerminalIcon } from "@/components/GeckoTerminalIcon";
import {
  count,
  formatCompactUsd,
  formatPercent,
  formatPrice,
  formatSignedCount,
  formatTokenBalance,
  formatUsd,
  getCardVisualState,
  getCompactPriceParts,
  getGeckoTerminalUrl,
  getHourlyFlow,
  shortenAddress,
  type CardVisualState,
  type TokenHolding,
} from "@/lib/portfolio";

const CARD_BORDER: Record<CardVisualState, string> = {
  Stable: "border-border",
  Caution: "border-status-caution/55",
  Risk: "border-status-risk/65",
  "High Risk": "border-status-high-risk border-t-4",
  Dead: "border-status-dead/60 border-dashed",
};

const BADGE_STYLE: Record<CardVisualState, string> = {
  Stable: "border-status-stable/25 bg-status-stable/10 text-status-stable",
  Caution: "border-status-caution/25 bg-status-caution/10 text-status-caution",
  Risk: "border-status-risk/25 bg-status-risk/10 text-status-risk",
  "High Risk": "border-status-high-risk/30 bg-status-high-risk/10 text-status-high-risk",
  Dead: "border-status-dead/25 bg-status-dead/10 text-status-dead",
};

const ALERT_STYLE: Record<CardVisualState, string> = {
  Stable: "border-status-stable/25 border-l-status-stable bg-status-stable/8 text-status-stable",
  Caution:
    "border-status-caution/25 border-l-status-caution bg-status-caution/8 text-status-caution",
  Risk: "border-status-risk/25 border-l-status-risk bg-status-risk/8 text-status-risk",
  "High Risk":
    "border-status-high-risk/25 border-l-status-high-risk bg-status-high-risk/8 text-status-high-risk",
  Dead: "border-status-dead/25 border-l-status-dead bg-status-dead/8 text-status-dead",
};

const ALERT_LABEL: Record<CardVisualState, string> = {
  "High Risk": "High Risk alert",
  Risk: "Risk alert",
  Caution: "Activity alert",
  Stable: "Trading update",
  Dead: "Activity update",
};

type ConcentrationTier = "spread" | "moderate" | "heavy" | "controlled";

function getConcentrationTier(percent: number | null): ConcentrationTier | null {
  if (percent === null) return null;
  if (percent < 35) return "spread";
  if (percent < 45) return "moderate";
  if (percent < 60) return "heavy";
  return "controlled";
}

const CONCENTRATION_COPY: Record<ConcentrationTier, string> = {
  spread: "Well spread out across holders.",
  moderate: "Moderate concentration, keep an eye on exits.",
  heavy: "Heavy concentration — big sells could drop the price.",
  controlled: "A few wallets control most of the coin.",
};

const CONCENTRATION_STYLE: Record<ConcentrationTier, string> = {
  spread: "border-status-stable/35 bg-status-stable/10 text-status-stable",
  moderate: "border-status-caution/35 bg-status-caution/10 text-status-caution",
  heavy: "border-status-risk/35 bg-status-risk/10 text-status-risk",
  controlled: "border-status-high-risk/35 bg-status-high-risk/10 text-status-high-risk",
};
const DEAD_CONCENTRATION_STYLE = "border-status-dead/35 bg-status-dead/10 text-status-dead";

/** Colors for one card; dead holdings replace every accent with gray. */
interface CardTones {
  foreground: string;
  buyer: string;
  seller: string;
  sol: string;
  info: string;
  balanceBorder: string;
  image: string;
  change: (value: number) => string;
}

const LIVE_TONES: CardTones = {
  foreground: "text-foreground",
  buyer: "text-status-stable",
  seller: "text-status-high-risk",
  sol: "text-solana",
  info: "text-monitoring-info",
  balanceBorder: "border-status-stable/35",
  image: "",
  change: (value) =>
    value === 0 ? "text-status-dead" : value > 0 ? "text-status-stable" : "text-status-high-risk",
};

const DEAD_TONES: CardTones = {
  foreground: "text-foreground/85",
  buyer: "text-status-dead",
  seller: "text-status-dead",
  sol: "text-status-dead",
  info: "text-status-dead",
  balanceBorder: "border-status-dead/35",
  image: "grayscale opacity-85",
  change: () => "text-status-dead",
};

const METRIC_BOX = "min-w-0 rounded-md border border-border bg-surface-inset p-4 sm:p-5";
const STAT_LABEL = "text-xs text-muted-foreground sm:text-sm";
const STAT_VALUE = "font-display text-xl font-semibold tabular-nums";

const solValue = (value: number) =>
  `${value.toLocaleString("en-US", { maximumFractionDigits: 2 })} SOL`;

const magnitude = (value: number) =>
  Math.abs(value).toLocaleString("en-US", { maximumFractionDigits: 1 });

function priceNote(change1hPct: number): string {
  if (change1hPct > 0) return `Surged ${magnitude(change1hPct)}% in 1 hour`;
  if (change1hPct < 0) return `Dropped ${magnitude(change1hPct)}% in 1 hour`;
  return "Unchanged in 1 hour";
}

function liquidityNote(token: TokenHolding): string {
  if (token.poolCount === 0) return "No indexed pool";
  if (token.liquidityChangePct === null) return "First reading for this wallet";
  const window = token.liquidityChange1hPct === null ? "since your last snapshot" : "in 1 hour";
  if (token.liquidityChangePct < 0) return `Dipped ${magnitude(token.liquidityChangePct)}% ${window}`;
  if (token.liquidityChangePct > 0) return `Grew ${magnitude(token.liquidityChangePct)}% ${window}`;
  return `Unchanged ${window}`;
}

function holderFlowNote(token: TokenHolding): string {
  if (token.poolCount === 0) return "No indexed pool";
  const net = token.uniqueBuyers1h - token.uniqueSellers1h;
  if (net > 0) return `${formatSignedCount(net)} net buyers in 1h`;
  if (net < 0) return `${count(Math.abs(net))} net sellers in 1h`;
  if (token.uniqueBuyers1h + token.uniqueSellers1h === 0) return "No activity in 1h";
  return "Even buyers & sellers in 1h";
}

interface MetricBoxProps {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  note: ReactNode;
  noteTone: string;
}

function NotAvailable({ compact = false }: { compact?: boolean }) {
  return (
    <span
      className={`font-sans font-normal tracking-normal text-muted-foreground/75 ${
        compact ? "text-xs" : "text-xs sm:text-sm"
      }`}
    >
      Not available
    </span>
  );
}

function FormattedPrice({ value }: { value: number }) {
  const parts = getCompactPriceParts(value);
  if (parts.zeroCount === null) return <>{parts.digits}</>;
  return (
    <span aria-label={formatPrice(value)}>
      {parts.prefix}
      <sub className="bottom-[-0.2em] mx-[0.5px] text-[0.68em] font-semibold opacity-85">
        {parts.zeroCount}
      </sub>
      {parts.digits}
    </span>
  );
}

function MetricBox({ icon, label, value, note, noteTone }: MetricBoxProps) {
  return (
    <div className={METRIC_BOX}>
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        {icon}
        {label}
      </div>
      <p className={`mt-2 break-words ${STAT_VALUE}`}>{value}</p>
      <p className={`mt-1.5 text-sm leading-relaxed ${noteTone}`}>{note}</p>
    </div>
  );
}

interface TokenCardProps {
  token: TokenHolding;
  solPriceUsd: number;
}

export function TokenCard({ token, solPriceUsd }: TokenCardProps) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  const state = getCardVisualState(token);
  const dead = state === "Dead";
  const tones = dead ? DEAD_TONES : LIVE_TONES;
  const flow = getHourlyFlow(token);
  const netHolderFlow = token.uniqueBuyers1h - token.uniqueSellers1h;
  const averageBuyPrice = token.avgBuyPriceUsd;
  // An unknown cost basis stays unknown: show a dash, never 0 or break-even.
  const returnSinceBuyPct =
    averageBuyPrice !== null && averageBuyPrice > 0
      ? ((token.priceUsd - averageBuyPrice) / averageBuyPrice) * 100
      : null;
  const concentrationTier = getConcentrationTier(token.top10HolderPct);
  const showWarningIcon = state === "High Risk" || state === "Risk" || state === "Caution";

  async function copyAddress() {
    try {
      await navigator.clipboard.writeText(token.id);
      setCopied(true);
      setCopyError(false);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopyError(true);
    }
  }

  return (
    <article
      aria-label={`${token.symbol} horizontal token card`}
      className={`min-w-0 rounded-lg border p-4 sm:p-6 lg:p-7 bg-card text-foreground ${CARD_BORDER[state]}`}
    >
      <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(240px,1.4fr)_minmax(450px,2.4fr)_190px] xl:gap-7">
        {/* Identity and balance */}
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            {token.imageUrl && !imageFailed ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={token.imageUrl}
                onError={() => setImageFailed(true)}
                alt={`${token.name} token icon`}
                width={56}
                height={56}
                className={`size-14 shrink-0 rounded-full object-cover ${tones.image}`}
              />
            ) : (
              <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-surface-elevated text-lg font-semibold">
                {token.symbol.slice(0, 2)}
              </span>
            )}
            <div className="min-w-0">
              <div className="flex min-w-0 items-baseline gap-2">
                <h2 className="shrink-0 font-display text-xl font-semibold">{token.symbol}</h2>
                <p className="min-w-0 truncate text-sm text-muted-foreground">{token.name}</p>
              </div>
              <div
                className={`mt-1.5 inline-flex max-w-full items-center gap-2 whitespace-nowrap rounded-full border bg-surface-elevated px-3 py-1 text-sm ${tones.balanceBorder}`}
              >
                <Wallet className={`size-3.5 shrink-0 ${tones.buyer}`} />
                <span className={`min-w-0 truncate font-semibold tabular-nums ${tones.foreground}`}>
                  <span className="font-medium">Balance: </span>
                  <span className={tones.buyer}>
                    {formatTokenBalance(token.balance)} {token.symbol}
                  </span>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Position */}
        <div className="grid min-w-0 grid-cols-2 gap-4 sm:grid-cols-3">
          <div className="min-w-0">
            <p className={STAT_LABEL}>Current value</p>
            <p className={`mt-1 break-words ${STAT_VALUE}`}>
              {token.usdValue > 0 && token.usdValue < 0.01 ? (
                <FormattedPrice value={token.usdValue} />
              ) : (
                formatUsd(token.usdValue)
              )}
            </p>
            <p className={`mt-1 text-xs tabular-nums ${tones.sol}`}>
              {solValue(solPriceUsd > 0 ? token.usdValue / solPriceUsd : 0)}
            </p>
          </div>
          <div className="min-w-0">
            <p className={STAT_LABEL}>Avg. buy price</p>
            <p
              className={`mt-1 break-words ${STAT_VALUE} ${
                averageBuyPrice === null ? "leading-none" : tones.foreground
              }`}
            >
              {averageBuyPrice === null ? <NotAvailable /> : <FormattedPrice value={averageBuyPrice} />}
            </p>
          </div>
          <div className="min-w-0">
            <p className={STAT_LABEL}>Return since buy</p>
            <p
              className={`mt-1 flex items-center gap-1 break-words ${STAT_VALUE} ${
                returnSinceBuyPct === null
                  ? "leading-none"
                  : tones.change(returnSinceBuyPct)
              }`}
            >
              {returnSinceBuyPct === null ? <NotAvailable /> : formatPercent(returnSinceBuyPct)}
              {returnSinceBuyPct !== null && returnSinceBuyPct > 0 && (
                <ArrowUp className="size-4 shrink-0" />
              )}
              {returnSinceBuyPct !== null && returnSinceBuyPct < 0 && (
                <ArrowDown className="size-4 shrink-0" />
              )}
            </p>
          </div>
        </div>

        {/* Status, address and chart link */}
        <div className="flex min-w-0 flex-wrap items-center gap-2 xl:flex-col xl:items-stretch">
          <span
            className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-md border px-3 text-sm font-semibold ${BADGE_STYLE[state]}`}
          >
            {showWarningIcon && <TriangleAlert className="size-4" />}
            {state}
          </span>
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex min-w-0 items-center rounded-md border border-border bg-surface-inset pl-2">
              <span title={token.id} className="truncate font-mono text-xs">
                {shortenAddress(token.id)}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="size-9 shrink-0"
                aria-label={`Copy ${token.symbol} token address`}
                title={copied ? "Copied" : "Copy token address"}
                onClick={copyAddress}
              >
                {copied ? <Check className={tones.buyer} /> : <Copy />}
              </Button>
            </div>
            <Button asChild variant="outline" className="h-9 shrink-0 gap-1 px-2">
              <a
                href={getGeckoTerminalUrl(token.id)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open ${token.symbol} on GeckoTerminal`}
                title="Open token page on GeckoTerminal"
              >
                <GeckoTerminalIcon className={`size-5! object-contain ${tones.image}`} />
                <ArrowUpRight className="size-3.5 text-muted-foreground" />
              </a>
            </Button>
          </div>
          <span className="sr-only" role="status">
            {copied ? `${token.symbol} address copied` : ""}
          </span>
          {copyError && (
            <p role="alert" className={`text-xs ${tones.seller}`}>
              Could not copy. Address: <span className="break-all">{token.id}</span>
            </p>
          )}
        </div>
      </div>

      {/* Hourly alert */}
      <div
        className={`mt-6 flex items-start gap-3 rounded-md border border-l-4 px-4 py-3 text-base leading-relaxed ${ALERT_STYLE[state]}`}
      >
        <span aria-hidden="true" className="relative mt-2 size-2.5 shrink-0">
          {!dead && (
            <span className="absolute inset-0 rounded-full bg-current opacity-60 motion-safe:animate-ping" />
          )}
          <span className="absolute inset-0 rounded-full bg-current" />
        </span>
        <p>
          <span className="font-semibold">{ALERT_LABEL[state]}: </span>
          <span className={tones.foreground}>{token.insight}</span>
        </p>
      </div>

      {/* Hourly metrics */}
      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <MetricBox
          icon={
            token.change1hPct < 0 ? (
              <TrendingDown aria-hidden="true" className={`size-5 shrink-0 ${tones.seller}`} />
            ) : (
              <TrendingUp
                aria-hidden="true"
                className={`size-5 shrink-0 ${tones.change(token.change1hPct)}`}
              />
            )
          }
          label="Token price"
          value={<FormattedPrice value={token.priceUsd} />}
          note={priceNote(token.change1hPct)}
          noteTone={tones.change(token.change1hPct)}
        />
        <MetricBox
          icon={<Droplet aria-hidden="true" className={`size-5 shrink-0 ${tones.info}`} />}
          label="Liquidity"
          value={token.poolCount === 0 ? <NotAvailable /> : formatCompactUsd(token.liquidityUsd)}
          note={liquidityNote(token)}
          noteTone={tones.change(token.liquidityChangePct ?? 0)}
        />
        <MetricBox
          icon={<Users aria-hidden="true" className={`size-5 shrink-0 ${tones.sol}`} />}
          label="Holder Flow (1h)"
          value={token.poolCount === 0 ? <NotAvailable /> : formatSignedCount(netHolderFlow)}
          note={holderFlowNote(token)}
          noteTone={token.poolCount === 0 ? "text-muted-foreground" : tones.change(netHolderFlow)}
        />
      </div>

      {/* Holder concentration */}
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border-[0.5px] border-border px-4 py-2">
        <span
          className={`inline-flex max-w-full shrink-0 rounded-full border px-2.5 py-1 text-sm font-semibold leading-relaxed tabular-nums ${
            dead
              ? DEAD_CONCENTRATION_STYLE
              : concentrationTier
                ? CONCENTRATION_STYLE[concentrationTier]
                : DEAD_CONCENTRATION_STYLE
          }`}
        >
          Top 10 wallets:{" "}
          {token.top10HolderPct === null ? (
            <span className="ml-1 inline-flex items-center">
              <NotAvailable compact />
            </span>
          ) : (
            `${token.top10HolderPct.toFixed(1)}%`
          )}
        </span>
        <p className={`min-w-0 text-base leading-relaxed ${tones.foreground}`}>
          {concentrationTier
            ? CONCENTRATION_COPY[concentrationTier]
            : "Holder concentration is not available for this token."}
        </p>
      </div>

      {/* Hourly order flow */}
      <div className="mt-5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums sm:text-sm">
          <span className={`font-medium ${tones.buyer}`}>
            Buyers {flow.buyPct}% ({count(token.buys1h)} trades)
          </span>
          <span className="order-first w-full text-center text-xs text-muted-foreground sm:order-none sm:w-auto">
            1h Order Flow
          </span>
          <span className={`font-medium ${tones.seller}`}>
            Sellers {flow.sellPct}% ({count(token.sells1h)} trades)
          </span>
        </div>
        <div
          aria-label={`${flow.buyPct}% buys and ${flow.sellPct}% sells in the last hour`}
          className="flex h-2 overflow-hidden rounded-full bg-surface-elevated"
        >
          {flow.total > 0 ? (
            <>
              <div
                className={`h-full ${dead ? "bg-status-dead/55" : "bg-status-stable/85"}`}
                style={{ width: `${flow.buyPct}%` }}
              />
              <div
                className={`h-full border-l-2 border-card ${dead ? "bg-status-dead/30" : "bg-status-high-risk/85"}`}
                style={{ width: `${flow.sellPct}%` }}
              />
            </>
          ) : (
            <div className="h-full w-full bg-status-dead/25" />
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums sm:text-sm">
          <span className={tones.buyer}>{count(token.uniqueBuyers1h)} unique buyers</span>
          <span className={tones.seller}>{count(token.uniqueSellers1h)} unique sellers</span>
        </div>
      </div>
    </article>
  );
}
