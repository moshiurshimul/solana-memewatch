import type { PortfolioSnapshot } from "./portfolio";

/**
 * Browser history, as the design document describes it.
 * Two snapshots per wallet under wallet_history_{address}:
 *   baseline - the anchor from the previous session, used for comparisons
 *   latest   - the fresh snapshot from the last scan
 */

const WALLET_KEY = "memewatch:wallet-address";
const HISTORY_PREFIX = "wallet_history_";

export interface WalletHistory {
  baseline: PortfolioSnapshot;
  latest: PortfolioSnapshot;
}

function isSnapshot(value: unknown): value is PortfolioSnapshot {
  if (!value || typeof value !== "object") return false;
  const snapshot = value as Partial<PortfolioSnapshot>;
  return (
    typeof snapshot.capturedAtMs === "number" &&
    typeof snapshot.totalUsd === "number" &&
    Array.isArray(snapshot.tokens)
  );
}

export function loadSavedWallet(): string | null {
  try {
    return window.localStorage.getItem(WALLET_KEY);
  } catch {
    return null;
  }
}

export function saveWallet(address: string): void {
  try {
    window.localStorage.setItem(WALLET_KEY, address);
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

export function loadHistory(address: string): WalletHistory | null {
  try {
    const raw = window.localStorage.getItem(`${HISTORY_PREFIX}${address}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<WalletHistory>;
    if (!isSnapshot(parsed.baseline) || !isSnapshot(parsed.latest)) return null;
    return { baseline: parsed.baseline, latest: parsed.latest };
  } catch {
    return null;
  }
}

/**
 * Saves the fresh snapshot. The baseline only moves forward when it is old
 * enough to compare against, so a quick refresh cannot erase the anchor.
 */
export function saveScan(address: string, snapshot: PortfolioSnapshot, minimumAgeMs: number): void {
  const now = snapshot.capturedAtMs;
  const history = loadHistory(address);

  let next: WalletHistory;
  if (!history) {
    next = { baseline: snapshot, latest: snapshot };
  } else {
    const baselineIsOldEnough = now - history.baseline.capturedAtMs >= minimumAgeMs;
    next = {
      baseline: baselineIsOldEnough ? history.latest : history.baseline,
      latest: snapshot,
    };
  }

  try {
    window.localStorage.setItem(`${HISTORY_PREFIX}${address}`, JSON.stringify(next));
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}
