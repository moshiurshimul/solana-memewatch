"use client";

import { Clock, TrendingDown, TrendingUp, AlertTriangle, Moon } from "lucide-react";
import { formatSnapshotTime, type VisitChangeKind } from "@/lib/portfolio";
import { usePortfolio } from "@/lib/portfolio-store";

const KIND_STYLES: Record<VisitChangeKind, { dot: string; icon: typeof TrendingDown }> = {
  "liquidity-drop": { dot: "text-status-risk bg-status-risk/14", icon: TrendingDown },
  recovered: { dot: "text-status-stable bg-status-stable/14", icon: TrendingUp },
  "selling-pressure": {
    dot: "text-status-high-risk bg-status-high-risk/14",
    icon: AlertTriangle,
  },
  inactive: { dot: "text-status-dead bg-status-dead/16", icon: Moon },
};

export function SinceLastVisit() {
  const {
    visitChanges,
    baseline,
    storedBaseline,
    compareBlockedMinutes,
    isScanning,
    walletAddress,
  } = usePortfolio();

  const shown = baseline ?? storedBaseline;

  return (
    <section
      aria-labelledby="since-last-visit-heading"
      className="rounded-2xl border border-border/80 bg-card p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2
            id="since-last-visit-heading"
            className="font-display text-xl font-semibold text-foreground"
          >
            Since Your Last Visit
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            What changed in your portfolio while you were away, compared against the snapshot saved
            in this browser.
          </p>
        </div>
        {shown && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-inset px-3 py-1 text-xs text-muted-foreground">
            <Clock className="size-3.5" aria-hidden="true" />
            Compared to {formatSnapshotTime(shown.capturedAtMs)}
          </span>
        )}
      </div>

      {isScanning ? (
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {[0, 1, 2, 3].map((idx) => (
            <div key={idx} className="calm-shimmer h-16 rounded-xl" />
          ))}
        </div>
      ) : !walletAddress ? (
        <div className="mt-5 rounded-xl bg-surface-inset px-4 py-3.5 text-sm text-muted-foreground">
          Load a wallet to start saving snapshots in this browser.
        </div>
      ) : !shown ? (
        <div className="mt-5 rounded-xl bg-surface-inset px-4 py-3.5 text-sm text-muted-foreground">
          Your monitoring history starts now. We&apos;ll show important portfolio changes on your
          next visit.
        </div>
      ) : compareBlockedMinutes !== null ? (
        <div className="mt-5 rounded-xl bg-surface-inset px-4 py-3.5 text-sm text-muted-foreground">
          Your saved snapshot is newer than five minutes. Changes appear after a short wait, so the
          comparison covers a meaningful period. Check again in about {compareBlockedMinutes}{" "}
          {compareBlockedMinutes === 1 ? "minute" : "minutes"}.
        </div>
      ) : visitChanges.length === 0 ? (
        <div className="mt-5 rounded-xl bg-surface-inset px-4 py-3.5 text-sm text-muted-foreground">
          No notable post-buy changes since {formatSnapshotTime(shown.capturedAtMs)}. Liquidity,
          order flow, and holder spread look steady.
        </div>
      ) : (
        <ul className="mt-5 grid gap-3 sm:grid-cols-2">
          {visitChanges.map((item) => {
            const style = KIND_STYLES[item.kind];
            const Icon = style.icon;
            return (
              <li
                key={item.kind}
                className="flex items-start gap-3 rounded-xl border border-border/60 bg-surface-inset p-4"
              >
                <span
                  className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg ${style.dot}`}
                >
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground">{item.headline}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                    {item.detail}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
