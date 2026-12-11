/**
 * Pure rules for Solana MemeWatch.
 * Thresholds come from "SOL MemeWathch Logic.docx". This file has no network
 * or browser access so the server and the browser can share it.
 */

export type AssetType = "meme" | "sol" | "stable" | "xstock" | "major";
export type MonitoringStatus = "Stable" | "Caution" | "Risk" | "High Risk";
export type CardVisualState = MonitoringStatus | "Dead";
export type ActivityState = "active" | "quiet" | "dead";

/** One holding with its market measurements. Returned by the server route. */
export interface TokenMetrics {
  id: string;
  symbol: string;
  name: string;
  assetType: AssetType;
  imageUrl?: string;
  balance: number;
  priceUsd: number;
  usdValue: number;
  change1hPct: number;
  change6hPct: number;
  change24hPct: number;
  liquidityUsd: number;
  /** Net liquidity-pool flow over the last 60 minutes, as a percentage. */
  liquidityChange1hPct: number | null;
  /** Average price this wallet paid for the token. Null when unknown. */
  avgBuyPriceUsd: number | null;
  /** Unrealized profit or loss in USD. Null when the cost basis is unknown. */
  unrealizedPnlUsd: number | null;
  volume1hUsd: number;
  buys1h: number;
  sells1h: number;
  uniqueBuyers1h: number;
  uniqueSellers1h: number;
  top10HolderPct: number | null;
  poolAddress: string | null;
  poolCount: number;
}

/** One token inside a saved browser snapshot. */
export interface TokenSnapshotEntry {
  id: string;
  symbol: string;
  priceUsd: number;
  usdValue: number;
  liquidityUsd: number;
  sellPressurePct: number;
  top10HolderPct: number | null;
  status: CardVisualState;
}

export interface PortfolioSnapshot {
  walletAddress: string;
  capturedAtMs: number;
  totalUsd: number;
  tokens: TokenSnapshotEntry[];
}

export type VisitChangeKind =
  | "liquidity-drop"
  | "recovered"
  | "selling-pressure"
  | "inactive";

export interface VisitChangeItem {
  kind: VisitChangeKind;
  headline: string;
  detail: string;
  symbols: string[];
}

export interface PortfolioSummary {
  totalUsd: number;
  totalSol: number;
  memeUsd: number;
  change1hUsd: number;
  change1hPct: number;
  change24hUsd: number;
  change24hPct: number;
  gainersCount: number;
  losersCount: number;
  activeCount: number;
  riskAlertsCount: number;
  deadCount: number;
}

/** A token after its measurements are compared with the saved snapshot. */
export interface TokenHolding extends TokenMetrics {
  liquidityChangePct: number | null;
  sellVolumeSharePct: number | null;
  uniqueSellRatio: number | null;
  sellPressurePct: number;
  activityState: ActivityState;
  liquiditySignal: MonitoringStatus | null;
  sellPressureSignal: MonitoringStatus;
  monitoringStatus: MonitoringStatus;
  deadReasons: string[];
  insight: string;
}

/** Display order of card states, most urgent first. */
export const STATUS_PRIORITY = ["High Risk", "Risk", "Caution", "Stable", "Dead"] as const;

const STATUS_RANK: Record<MonitoringStatus, number> = {
  Stable: 0,
  Caution: 1,
  Risk: 2,
  "High Risk": 3,
};

/** The whole comparison waits this long, as the document requires. */
export const SNAPSHOT_MIN_AGE_MS = 5 * 60 * 1000;

const BASE58_SOLANA_REGEX = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export function isValidSolanaAddress(value: string): boolean {
  return BASE58_SOLANA_REGEX.test(value.trim());
}

export function highestStatus(levels: (MonitoringStatus | null)[]): MonitoringStatus {
  let worst: MonitoringStatus = "Stable";
  for (const level of levels) {
    if (level && STATUS_RANK[level] > STATUS_RANK[worst]) worst = level;
  }
  return worst;
}

/* ---------------------------------------------------------------- *
 * Dead tokens
 * ---------------------------------------------------------------- */

type DeadInput = Pick<TokenMetrics, "liquidityUsd" | "buys1h" | "sells1h" | "poolCount">;

/**
 * A token is dead only when it has no indexed pool or liquidity is under $2,000
 * with zero trades in the last hour. Any 1-hour trade wakes it up.
 */
export function getDeadReasons(token: DeadInput): string[] {
  const noHourlyTrades = token.buys1h + token.sells1h === 0;
  const reasons: string[] = [];

  // No indexed pool means the token cannot trade on any tracked pool. Small
  // coins stay visible here instead of hiding in the wallet dust.
  if (token.poolCount === 0) {
    reasons.push("No indexed liquidity pool was found for this token.");
    return reasons;
  }

  if (token.liquidityUsd < 2000 && noHourlyTrades) {
    reasons.push(
      `Pool liquidity is only ${formatCompactUsd(token.liquidityUsd)} and the pool had no trades in the last hour.`,
    );
  }

  return reasons;
}

export function isDeadToken(token: DeadInput): boolean {
  return getDeadReasons(token).length > 0;
}

export function isMemeCoin(token: Pick<TokenMetrics, "assetType">): boolean {
  return token.assetType === "meme";
}

export function isDustToken(token: Pick<TokenMetrics, "balance">): boolean {
  return token.balance <= 1;
}

export function isActiveToken(token: Pick<TokenHolding, "activityState">): boolean {
  return token.activityState === "active";
}

/* ---------------------------------------------------------------- *
 * Signal 1: liquidity change (compared with the previous snapshot)
 * ---------------------------------------------------------------- */

export function getLiquiditySignal(changePct: number | null): MonitoringStatus | null {
  if (changePct === null) return null;
  const drop = -changePct;
  if (drop >= 38) return "High Risk";
  if (drop >= 20) return "Risk";
  if (drop >= 10) return "Caution";
  return "Stable";
}

/* ---------------------------------------------------------------- *
 * Signal 2: sell pressure
 * ---------------------------------------------------------------- */

export interface SellPressureInput {
  change1hPct: number;
  change6hPct: number;
  buys1h: number;
  sells1h: number;
  uniqueBuyers1h: number;
  uniqueSellers1h: number;
  volume1hUsd: number;
  liquidityUsd: number;
}

export interface SellPressureReading {
  level: MonitoringStatus;
  priceLevel: number;
  uniqueLevel: number;
  volumeLevel: number;
  sellVolumeSharePct: number | null;
  uniqueSellRatio: number | null;
}

/** 0 means no warning sign, 3 means the severe form of that sign. */
function priceLevel(change1hPct: number, change6hPct: number): number {
  const drop = -change1hPct;
  if (drop > 40) return 3;
  if (drop > 30 && change6hPct < 0) return 3;
  if (drop >= 25 && change6hPct <= 0) return 2;
  if (drop >= 15 && change6hPct <= 0) return 1;
  return 0;
}

function uniqueLevel(sellers: number, buyers: number): number {
  const netOutflow = sellers - buyers;
  if (netOutflow <= 0) return 0;
  const ratio = buyers > 0 ? sellers / buyers : Number.POSITIVE_INFINITY;
  if ((ratio > 2.2 && netOutflow >= 10) || (netOutflow >= 40 && ratio >= 1.35)) return 3;
  if ((ratio >= 1.8 && sellers >= 10 && netOutflow >= 5) || (netOutflow >= 20 && ratio >= 1.3)) {
    return 2;
  }
  if ((ratio >= 1.5 && netOutflow >= 3) || (netOutflow >= 10 && ratio >= 1.2)) return 1;
  return 0;
}

function volumeLevel(sellVolumeSharePct: number | null): number {
  if (sellVolumeSharePct === null) return 0;
  if (sellVolumeSharePct >= 25) return 3;
  if (sellVolumeSharePct >= 15) return 2;
  if (sellVolumeSharePct >= 8) return 1;
  return 0;
}

/**
 * Combine, do not isolate: a price drop alone never reaches Risk or High Risk.
 * The document asks for at least two warning signs together, and confirmation
 * from unique sellers.
 */
export function readSellPressure(input: SellPressureInput): SellPressureReading {
  const totalTrades = input.buys1h + input.sells1h;
  const sellShare = totalTrades > 0 ? input.sells1h / totalTrades : 0;
  const sellVolumeSharePct =
    input.liquidityUsd > 0 && input.volume1hUsd > 0
      ? ((input.volume1hUsd * sellShare) / input.liquidityUsd) * 100
      : null;
  const uniqueSellRatio =
    input.uniqueBuyers1h > 0
      ? input.uniqueSellers1h / input.uniqueBuyers1h
      : input.uniqueSellers1h > 0
        ? Number.POSITIVE_INFINITY
        : null;

  const price = priceLevel(input.change1hPct, input.change6hPct);
  const unique = uniqueLevel(input.uniqueSellers1h, input.uniqueBuyers1h);
  const volume = volumeLevel(sellVolumeSharePct);

  const levels = [price, unique, volume];
  const severe = levels.filter((level) => level === 3).length;
  const atRisk = levels.filter((level) => level >= 2).length;
  const atCaution = levels.filter((level) => level >= 1).length;
  const confirmed = unique >= 1;

  let level: MonitoringStatus = "Stable";
  if (severe >= 2) level = "High Risk";
  else if (price === 3 && unique >= 1) level = "High Risk";
  else if (atRisk >= 2) level = "Risk";
  else if (atCaution >= 3) level = "Risk";
  else if (atCaution >= 2 && confirmed) level = "Caution";

  return {
    level,
    priceLevel: price,
    uniqueLevel: unique,
    volumeLevel: volume,
    sellVolumeSharePct,
    uniqueSellRatio,
  };
}

/* ---------------------------------------------------------------- *
 * Building a holding
 * ---------------------------------------------------------------- */

export function getHourlyFlow(token: Pick<TokenHolding, "buys1h" | "sells1h">) {
  const total = token.buys1h + token.sells1h;
  const buyPct = total > 0 ? Math.round((token.buys1h / total) * 100) : 0;
  return { total, buyPct, sellPct: total > 0 ? 100 - buyPct : 0 };
}

export function buildTokenHolding(
  metrics: TokenMetrics,
  previous: TokenSnapshotEntry | null,
): TokenHolding {
  // The 1-hour pool flow is measured now, so it wins over the older snapshot.
  const liquidityChangePct =
    metrics.liquidityChange1hPct !== null
      ? metrics.liquidityChange1hPct
      : previous && previous.liquidityUsd > 0 && metrics.liquidityUsd > 0
        ? ((metrics.liquidityUsd - previous.liquidityUsd) / previous.liquidityUsd) * 100
        : null;

  const deadReasons = getDeadReasons(metrics);
  const dead = deadReasons.length > 0;
  const flow = getHourlyFlow(metrics);
  const sellPressurePct = flow.sellPct;

  const sellPressure = readSellPressure({
    change1hPct: metrics.change1hPct,
    change6hPct: metrics.change6hPct,
    buys1h: metrics.buys1h,
    sells1h: metrics.sells1h,
    uniqueBuyers1h: metrics.uniqueBuyers1h,
    uniqueSellers1h: metrics.uniqueSellers1h,
    volume1hUsd: metrics.volume1hUsd,
    liquidityUsd: metrics.liquidityUsd,
  });

  // Alerts come from price, selling pressure, and liquidity only.
  // Top 10 holder concentration is card information, never an alert.
  const liquiditySignal = dead ? null : getLiquiditySignal(liquidityChangePct);
  const monitoringStatus = highestStatus([liquiditySignal, sellPressure.level]);

  const holding: TokenHolding = {
    ...metrics,
    liquidityChangePct,
    sellVolumeSharePct: sellPressure.sellVolumeSharePct,
    uniqueSellRatio: sellPressure.uniqueSellRatio,
    sellPressurePct,
    activityState: dead ? "dead" : flow.total === 0 ? "quiet" : "active",
    liquiditySignal,
    sellPressureSignal: sellPressure.level,
    monitoringStatus,
    deadReasons,
    insight: "",
  };

  holding.insight = getInsight(holding);
  return holding;
}

/** One plain sentence that names the evidence behind the status. */
export function getInsight(token: TokenHolding): string {
  const flow = getHourlyFlow(token);

  if (token.deadReasons.length > 0) {
    return `No pickup in trading yet. ${token.deadReasons[0]}`;
  }

  if (token.poolCount === 0) {
    return "No indexed pool yet, so liquidity and trade data are not available.";
  }

  const netSellers = token.uniqueSellers1h - token.uniqueBuyers1h;

  if (token.sellPressureSignal === "High Risk" || token.sellPressureSignal === "Risk") {
    const flowPart = netSellers > 0 ? `, with ${count(netSellers)} net sellers` : "";
    const share =
      token.sellVolumeSharePct === null
        ? ""
        : ` About ${token.sellVolumeSharePct.toFixed(0)}% of pool liquidity traded as sells.`;
    return `${flow.sellPct}% of trades in the last hour were sells (${count(token.sells1h)} sells against ${count(token.buys1h)} buys)${flowPart}.${share}`;
  }

  if (token.sellPressureSignal === "Caution") {
    const flowPart =
      netSellers > 0
        ? `with ${count(netSellers)} net sellers (${count(token.uniqueSellers1h)} sellers vs ${count(token.uniqueBuyers1h)} buyers)`
        : `and ${count(token.uniqueSellers1h)} unique wallets sold against ${count(token.uniqueBuyers1h)} that bought`;
    return `Early weakness: ${flow.sellPct}% of the last hour's trades were sells (${count(token.sells1h)} sells against ${count(token.buys1h)} buys), ${flowPart}.`;
  }

  if (token.liquiditySignal === "High Risk" || token.liquiditySignal === "Risk") {
    return `Liquidity fell ${Math.abs(token.liquidityChangePct ?? 0).toFixed(1)}% in the last hour, to ${formatCompactUsd(token.liquidityUsd)}.`;
  }

  if (token.liquiditySignal === "Caution") {
    return `Liquidity fell ${Math.abs(token.liquidityChangePct ?? 0).toFixed(1)}% in the last hour. ${flow.buyPct}% of the last hour's trades were buys.`;
  }

  if (flow.total === 0) {
    return `No trades in the last hour. Liquidity is ${formatCompactUsd(token.liquidityUsd)}.`;
  }

  return `Steady trading activity: ${flow.buyPct}% of the last hour's trades were buys (${count(token.buys1h)} buys, ${count(token.sells1h)} sells).`;
}

export function getCardVisualState(token: TokenHolding): CardVisualState {
  return isDeadToken(token) ? "Dead" : token.monitoringStatus;
}

export function isRiskAlertToken(token: TokenHolding): boolean {
  if (isDeadToken(token)) return false;
  return token.monitoringStatus !== "Stable";
}

/* ---------------------------------------------------------------- *
 * Summary and history
 * ---------------------------------------------------------------- */

export function getGainers(tokens: TokenHolding[]): TokenHolding[] {
  return tokens
    .filter((token) => token.change1hPct > 0)
    .sort((a, b) => b.change1hPct - a.change1hPct);
}

export function getLosers(tokens: TokenHolding[]): TokenHolding[] {
  return tokens
    .filter((token) => token.change1hPct < 0)
    .sort((a, b) => a.change1hPct - b.change1hPct);
}

export function computePortfolioSummary(
  tokens: TokenHolding[],
  solPriceUsd: number,
  totalUsdFromWallet?: number,
): PortfolioSummary {
  let memeUsd = 0;
  let previousMemeUsd1h = 0;
  let previousMemeUsd24h = 0;

  for (const token of tokens) {
    if (!isMemeCoin(token)) continue;
    memeUsd += token.usdValue;
    // Invalid -100% data cannot rebuild a prior price; ignore that delta.
    const hourlyDivisor = 1 + token.change1hPct / 100;
    const dailyDivisor = 1 + token.change24hPct / 100;
    previousMemeUsd1h += hourlyDivisor > 0 ? token.usdValue / hourlyDivisor : token.usdValue;
    previousMemeUsd24h += dailyDivisor > 0 ? token.usdValue / dailyDivisor : token.usdValue;
  }

  const monitored = tokens.filter((token) => !isDustToken(token));
  const change1hUsd = memeUsd - previousMemeUsd1h;
  const change24hUsd = memeUsd - previousMemeUsd24h;
  const totalUsd =
    totalUsdFromWallet !== undefined ? totalUsdFromWallet : tokens.reduce((sum, t) => sum + t.usdValue, 0);

  return {
    totalUsd,
    totalSol: solPriceUsd > 0 ? totalUsd / solPriceUsd : 0,
    memeUsd,
    change1hUsd,
    change1hPct: previousMemeUsd1h > 0 ? (change1hUsd / previousMemeUsd1h) * 100 : 0,
    change24hUsd,
    change24hPct: previousMemeUsd24h > 0 ? (change24hUsd / previousMemeUsd24h) * 100 : 0,
    gainersCount: getGainers(monitored).length,
    losersCount: getLosers(monitored).length,
    activeCount: monitored.filter(isActiveToken).length,
    riskAlertsCount: monitored.filter(isRiskAlertToken).length,
    deadCount: monitored.filter((token) => isDeadToken(token)).length,
  };
}

export function createSnapshot(
  walletAddress: string,
  tokens: TokenHolding[],
  capturedAtMs: number,
  totalUsd: number,
): PortfolioSnapshot {
  return {
    walletAddress,
    capturedAtMs,
    totalUsd,
    tokens: tokens.map((token) => ({
      id: token.id,
      symbol: token.symbol,
      priceUsd: token.priceUsd,
      usdValue: token.usdValue,
      liquidityUsd: token.liquidityUsd,
      sellPressurePct: token.sellPressurePct,
      top10HolderPct: token.top10HolderPct,
      status: getCardVisualState(token),
    })),
  };
}

export function compareSnapshots(
  previous: PortfolioSnapshot | null,
  current: TokenHolding[],
): VisitChangeItem[] {
  if (!previous) return [];
  const prevMap = new Map(previous.tokens.map((item) => [item.id, item]));

  const liquidityDrops: string[] = [];
  const recovered: string[] = [];
  const sellingPressure: string[] = [];
  const becameInactive: string[] = [];

  for (const token of current) {
    const prev = prevMap.get(token.id);
    if (!prev) continue;
    const nextState = getCardVisualState(token);

    if (prev.status !== "Dead" && nextState === "Dead") {
      becameInactive.push(token.symbol);
      continue;
    }

    if (
      (prev.status === "Dead" ||
        prev.status === "Risk" ||
        prev.status === "Caution" ||
        prev.status === "High Risk") &&
      nextState === "Stable"
    ) {
      recovered.push(token.symbol);
    }

    if (
      prev.liquidityUsd > 0 &&
      (token.liquidityUsd - prev.liquidityUsd) / prev.liquidityUsd <= -0.15
    ) {
      liquidityDrops.push(token.symbol);
    }

    if (token.sellPressurePct - prev.sellPressurePct >= 10) {
      sellingPressure.push(token.symbol);
    }
  }

  const items: VisitChangeItem[] = [];
  const plural = (count: number) => (count === 1 ? "token" : "tokens");

  if (liquidityDrops.length > 0) {
    items.push({
      kind: "liquidity-drop",
      headline: `${liquidityDrops.length} ${plural(liquidityDrops.length)} experienced liquidity declines.`,
      detail: `Pool depth thinned by 15% or more in ${liquidityDrops.join(", ")}.`,
      symbols: liquidityDrops,
    });
  }
  if (recovered.length > 0) {
    items.push({
      kind: "recovered",
      headline: `${recovered.length} ${plural(recovered.length)} recovered.`,
      detail: `Trading activity and pool stability returned for ${recovered.join(", ")}.`,
      symbols: recovered,
    });
  }
  if (sellingPressure.length > 0) {
    items.push({
      kind: "selling-pressure",
      headline: `${sellingPressure.length} ${plural(sellingPressure.length)} showed increased selling pressure.`,
      detail: `Sell orders outpaced buys noticeably in ${sellingPressure.join(", ")}.`,
      symbols: sellingPressure,
    });
  }
  if (becameInactive.length > 0) {
    items.push({
      kind: "inactive",
      headline: `${becameInactive.length} ${plural(becameInactive.length)} became inactive.`,
      detail: `Volume and liquidity dropped below active thresholds in ${becameInactive.join(", ")}.`,
      symbols: becameInactive,
    });
  }
  return items;
}

export type DeadWidgetTone = "positive" | "negative" | "neutral" | "mixed";

export interface DeadWidgetCopy {
  count: number;
  message: string;
  tone: DeadWidgetTone;
  newlyDeadCount: number;
  revivedCount: number;
}

/** The exact widget wording table from the design document. */
export function getDeadTokensWidgetCopy(
  tokens: TokenHolding[],
  baseline: PortfolioSnapshot | null,
): DeadWidgetCopy {
  const monitored = tokens.filter((token) => !isDustToken(token));
  const dead = monitored.filter(isDeadToken);
  if (!baseline) {
    return {
      count: dead.length,
      message: dead.length === 0 ? "0 tokens went quiet last hour!" : "No pickup in trading yet",
      tone: dead.length === 0 ? "positive" : "neutral",
      newlyDeadCount: 0,
      revivedCount: 0,
    };
  }

  const previouslyDead = new Set(
    baseline.tokens.filter((token) => token.status === "Dead").map((token) => token.id),
  );
  const newlyDead = dead.filter((token) => !previouslyDead.has(token.id)).length;
  const revived = monitored.filter(
    (token) => !isDeadToken(token) && previouslyDead.has(token.id),
  ).length;
  const stillDead = dead.length - newlyDead;
  const plural = (count: number) => (count === 1 ? "token" : "tokens");

  let message: string;
  let tone: DeadWidgetTone;
  if (newlyDead > 0 && revived > 0) {
    message = `${newlyDead} went quiet, ${revived} back to life last hour`;
    tone = "mixed";
  } else if (revived > 0) {
    message = `${revived} ${plural(revived)} back to life last hour!`;
    tone = "positive";
  } else if (newlyDead > 0) {
    message = `Heads up — ${newlyDead} ${plural(newlyDead)} went quiet last hour`;
    tone = "negative";
  } else if (stillDead > 0) {
    message = "No pickup in trading yet";
    tone = "neutral";
  } else {
    message = "0 tokens went quiet last hour!";
    tone = "positive";
  }

  return {
    count: dead.length,
    message,
    tone,
    newlyDeadCount: newlyDead,
    revivedCount: revived,
  };
}

/* ---------------------------------------------------------------- *
 * Display helpers
 * ---------------------------------------------------------------- */

export const TOKEN_PAGE_SIZE = 10;

export function getPagedTokens<T>(tokens: T[], visibleCount: number): T[] {
  return tokens.slice(0, Math.max(0, visibleCount));
}

export function getNextVisibleCount(visibleCount: number, total: number): number {
  return Math.min(total, visibleCount + TOKEN_PAGE_SIZE);
}

export function getGeckoTerminalUrl(mintAddress: string): string {
  return `https://www.geckoterminal.com/solana/tokens/${mintAddress}`;
}

export function formatUsd(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  return `${sign}$${abs.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatCompactUsd(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(1)}K`;
  return `${sign}$${abs.toFixed(0)}`;
}

export interface CompactPriceParts {
  prefix: string;
  zeroCount: number | null;
  digits: string;
}

/**
 * Splits tiny sub-cent prices (4+ leading zeros after the decimal) into
 * CoinGecko-style subscript parts, e.g. 0.00003456 -> "$0.0", 4, "3456".
 */
export function getCompactPriceParts(price: number): CompactPriceParts {
  if (!Number.isFinite(price) || price <= 0) {
    return { prefix: "", zeroCount: null, digits: "$0.00" };
  }
  if (price >= 1) return { prefix: "", zeroCount: null, digits: `$${price.toFixed(3)}` };
  if (price >= 0.01) return { prefix: "", zeroCount: null, digits: `$${price.toFixed(4)}` };
  if (price >= 0.0001) return { prefix: "", zeroCount: null, digits: `$${price.toFixed(6)}` };

  const [mantissa, expStr] = price.toExponential(3).split("e");
  const exp = Number.parseInt(expStr ?? "0", 10);
  const leadingZeros = Math.max(0, -exp - 1);
  if (leadingZeros < 4) {
    return { prefix: "", zeroCount: null, digits: `$${price.toFixed(6)}` };
  }
  const significant = mantissa.replace(".", "").replace(/0+$/, "") || "0";
  return {
    prefix: "$0.0",
    zeroCount: leadingZeros,
    digits: significant,
  };
}

export function formatPrice(price: number): string {
  const parts = getCompactPriceParts(price);
  if (parts.zeroCount === null) return parts.digits;
  return `$0.${"0".repeat(parts.zeroCount)}${parts.digits}`;
}

export function formatTokenBalance(balance: number): string {
  if (balance >= 1_000_000) return `${(balance / 1_000_000).toFixed(2)}M`;
  if (balance >= 1_000) return `${(balance / 1_000).toFixed(1)}K`;
  if (balance > 0 && balance < 0.01) {
    return balance.toLocaleString("en-US", { maximumFractionDigits: 6 });
  }
  if (balance > 0 && balance < 1) {
    return balance.toLocaleString("en-US", { maximumFractionDigits: 4 });
  }
  return balance.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

export function formatPercent(value: number): string {
  const prefix = value > 0 ? "+" : "";
  return `${prefix}${value.toFixed(2)}%`;
}

export function formatSignedCount(value: number): string {
  return value > 0 ? `+${count(value)}` : count(value);
}

export function count(value: number): string {
  return value.toLocaleString("en-US");
}

export function shortenAddress(address: string): string {
  if (address.length <= 12) return address;
  return `${address.slice(0, 5)}…${address.slice(-4)}`;
}

export function formatSnapshotTime(capturedAtMs: number): string {
  return new Date(capturedAtMs).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
