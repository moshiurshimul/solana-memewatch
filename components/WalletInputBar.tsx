"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Search, Loader2, X } from "lucide-react";
import { usePortfolio } from "@/lib/portfolio-store";

export function WalletInputBar() {
  const { walletAddress, isScanning, trackWallet, error } = usePortfolio();
  const [input, setInput] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (walletAddress) setInput(walletAddress);
  }, [walletAddress]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = trackWallet(input);
    setLocalError(result.ok ? null : (result.error ?? "Unable to check that wallet."));
  }

  function handleClear() {
    setInput("");
    setLocalError(null);
    inputRef.current?.focus();
  }

  const message = localError ?? error;

  return (
    <section aria-label="Track a public Solana wallet" className="space-y-3">
      <form onSubmit={handleSubmit} noValidate>
        <div className="wallet-beam-shell" data-scanning={isScanning ? "true" : "false"}>
          <div className="flex flex-col gap-2 rounded-[calc(1.5rem-1.5px)] bg-card p-2.5 sm:flex-row sm:items-center sm:rounded-full sm:p-2 sm:pl-5">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(event) => {
                  setInput(event.target.value);
                  if (localError) setLocalError(null);
                }}
                placeholder="Paste any public Solana wallet address..."
                aria-label="Public Solana wallet address"
                className="w-full min-w-0 bg-transparent py-1.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none sm:text-base"
              />
              {input.length > 0 && !isScanning && (
                <button
                  type="button"
                  onClick={handleClear}
                  aria-label="Clear wallet address"
                  title="Clear wallet address"
                  className="flex size-7 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-surface-elevated hover:text-foreground"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
            <button
              type="submit"
              disabled={isScanning}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-92 disabled:opacity-70"
            >
              {isScanning ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Scanning…
                </>
              ) : (
                "Track Wallet"
              )}
            </button>
          </div>
        </div>
      </form>

      {message ? (
        <p role="alert" className="px-2 text-sm text-status-high-risk">
          {message}
        </p>
      ) : (
        <p className="px-2 text-xs text-muted-foreground">
          Public address only — no wallet connection, no signing, no API keys.
        </p>
      )}
    </section>
  );
}
