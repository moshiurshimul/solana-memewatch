"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  SNAPSHOT_MIN_AGE_MS,
  buildTokenHolding,
  compareSnapshots,
  computePortfolioSummary,
  createSnapshot,
  isDustToken,
  isValidSolanaAddress,
  type PortfolioSnapshot,
  type PortfolioSummary,
  type TokenHolding,
  type TokenMetrics,
  type VisitChangeItem,
} from "./portfolio";
import { loadHistory, loadSavedWallet, saveScan, saveWallet } from "./storage";

interface PortfolioResponse {
  holdings?: TokenMetrics[];
  totalUsd?: number;
  solPriceUsd?: number;
  truncated?: boolean;
  error?: string;
  code?: string;
}

interface PortfolioContextValue {
  walletAddress: string;
  tokens: TokenHolding[];
  solPriceUsd: number;
  totalUsd: number;
  summary: PortfolioSummary;
  /** Snapshot used for "Since Your Last Visit"; null when it is too new. */
  baseline: PortfolioSnapshot | null;
  /** Any saved baseline, even when it is younger than five minutes. */
  storedBaseline: PortfolioSnapshot | null;
  compareBlockedMinutes: number | null;
  visitChanges: VisitChangeItem[];
  hasLoaded: boolean;
  isScanning: boolean;
  truncated: boolean;
  error: string | null;
  scanNonce: number;
  trackWallet: (address: string) => { ok: boolean; error?: string };
  rescan: () => void;
}

const PortfolioContext = createContext<PortfolioContextValue | null>(null);

export function PortfolioProvider({ children }: { children: ReactNode }) {
  const [walletAddress, setWalletAddress] = useState("");
  const [tokens, setTokens] = useState<TokenHolding[]>([]);
  const [totalUsd, setTotalUsd] = useState(0);
  const [solPriceUsd, setSolPriceUsd] = useState(0);
  const [baseline, setBaseline] = useState<PortfolioSnapshot | null>(null);
  const [storedBaseline, setStoredBaseline] = useState<PortfolioSnapshot | null>(null);
  const [compareBlockedMinutes, setCompareBlockedMinutes] = useState<number | null>(null);
  const [visitChanges, setVisitChanges] = useState<VisitChangeItem[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [truncated, setTruncated] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scanNonce, setScanNonce] = useState(0);

  const scan = useCallback(async (address: string) => {
    const trimmed = address.trim();
    if (!isValidSolanaAddress(trimmed)) {
      setError("That doesn't look like a valid Solana address (32–44 base58 characters).");
      return;
    }

    setIsScanning(true);
    setError(null);

    try {
      const response = await fetch(`/api/portfolio?address=${encodeURIComponent(trimmed)}`, {
        cache: "no-store",
      });
      const payload = (await response.json().catch(() => null)) as PortfolioResponse | null;

      if (!response.ok || !payload || !Array.isArray(payload.holdings)) {
        setError(payload?.error ?? "Unable to fetch wallet data");
        setHasLoaded(true);
        return;
      }

      const history = loadHistory(trimmed);
      const previous = history?.baseline ?? null;
      const ageMs = previous ? Date.now() - previous.capturedAtMs : null;
      const comparable = previous !== null && ageMs !== null && ageMs >= SNAPSHOT_MIN_AGE_MS;

      const previousById = new Map(
        (comparable && previous ? previous.tokens : []).map((entry) => [entry.id, entry]),
      );
      const holdings = payload.holdings.map((metrics) =>
        buildTokenHolding(metrics, previousById.get(metrics.id) ?? null),
      );
      const monitoredHoldings = holdings.filter((holding) => !isDustToken(holding));

      const walletTotal = payload.totalUsd ?? 0;
      const snapshot = createSnapshot(trimmed, monitoredHoldings, Date.now(), walletTotal);

      setWalletAddress(trimmed);
      setTokens(holdings);
      setTotalUsd(walletTotal);
      setSolPriceUsd(payload.solPriceUsd ?? 0);
      setTruncated(Boolean(payload.truncated));
      setStoredBaseline(previous);
      setBaseline(comparable ? previous : null);
      setCompareBlockedMinutes(
        !comparable && previous && ageMs !== null
          ? Math.max(1, Math.ceil((SNAPSHOT_MIN_AGE_MS - ageMs) / 60_000))
          : null,
      );
      setVisitChanges(compareSnapshots(comparable ? previous : null, monitoredHoldings));
      setHasLoaded(true);
      setScanNonce((nonce) => nonce + 1);

      saveWallet(trimmed);
      saveScan(trimmed, snapshot, SNAPSHOT_MIN_AGE_MS);
    } catch {
      setError("Unable to fetch wallet data.");
      setHasLoaded(true);
    } finally {
      setIsScanning(false);
    }
  }, []);

  // Load the wallet from the last visit once, as the document requires.
  useEffect(() => {
    const saved = loadSavedWallet();
    if (saved && isValidSolanaAddress(saved)) {
      void scan(saved);
    } else {
      setHasLoaded(true);
    }
  }, [scan]);

  const trackWallet = useCallback(
    (rawAddress: string) => {
      const trimmed = rawAddress.trim();
      if (!trimmed) {
        return { ok: false, error: "Paste a public Solana wallet address to start monitoring." };
      }
      if (!isValidSolanaAddress(trimmed)) {
        return {
          ok: false,
          error: "That doesn't look like a valid Solana address (32–44 base58 characters).",
        };
      }
      void scan(trimmed);
      return { ok: true };
    },
    [scan],
  );

  const rescan = useCallback(() => {
    if (walletAddress) void scan(walletAddress);
  }, [scan, walletAddress]);

  const summary = useMemo(
    () => computePortfolioSummary(tokens, solPriceUsd, totalUsd),
    [tokens, solPriceUsd, totalUsd],
  );

  const value = useMemo<PortfolioContextValue>(
    () => ({
      walletAddress,
      tokens,
      solPriceUsd,
      totalUsd,
      summary,
      baseline,
      storedBaseline,
      compareBlockedMinutes,
      visitChanges,
      hasLoaded,
      isScanning,
      truncated,
      error,
      scanNonce,
      trackWallet,
      rescan,
    }),
    [
      walletAddress,
      tokens,
      solPriceUsd,
      totalUsd,
      summary,
      baseline,
      storedBaseline,
      compareBlockedMinutes,
      visitChanges,
      hasLoaded,
      isScanning,
      truncated,
      error,
      scanNonce,
      trackWallet,
      rescan,
    ],
  );

  return <PortfolioContext.Provider value={value}>{children}</PortfolioContext.Provider>;
}

export function usePortfolio(): PortfolioContextValue {
  const context = useContext(PortfolioContext);
  if (!context) throw new Error("usePortfolio must be used inside PortfolioProvider");
  return context;
}
