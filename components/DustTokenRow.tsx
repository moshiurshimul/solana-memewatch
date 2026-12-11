"use client";

import { useState } from "react";
import { Wallet } from "lucide-react";
import { formatTokenBalance, type TokenHolding } from "@/lib/portfolio";

interface DustTokenRowProps {
  token: TokenHolding;
}

/** Compact single-row item for dust holdings (balance <= 1 token). */
export function DustTokenRow({ token }: DustTokenRowProps) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <article
      aria-label={`${token.symbol} dust token row`}
      className="flex flex-wrap items-center justify-start gap-x-4 gap-y-2 px-4 py-3.5 sm:px-6"
    >
      <div className="flex min-w-0 max-w-full items-center gap-3">
        {token.imageUrl && !imageFailed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={token.imageUrl}
            onError={() => setImageFailed(true)}
            alt={`${token.name} token icon`}
            width={40}
            height={40}
            className="size-10 shrink-0 rounded-full object-cover opacity-90 saturate-75"
          />
        ) : (
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-elevated/80 text-sm font-semibold text-foreground/85">
            {token.symbol.slice(0, 2)}
          </span>
        )}

        <div className="flex min-w-0 items-baseline gap-2.5">
          <h3 className="shrink-0 font-display text-base font-semibold text-foreground/90 sm:text-lg">
            {token.symbol}
          </h3>
          <p className="min-w-0 truncate text-sm text-muted-foreground/85">{token.name}</p>
        </div>
      </div>

      <div className="inline-flex max-w-full shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-surface-inset/90 px-3 py-1 text-sm">
        <Wallet className="size-3.5 shrink-0 text-status-stable/70" aria-hidden="true" />
        <span className="min-w-0 truncate font-semibold text-foreground/90 tabular-nums">
          <span className="font-medium text-muted-foreground">Balance: </span>
          <span className="text-status-stable/80">
            {formatTokenBalance(token.balance)} {token.symbol}
          </span>
        </span>
      </div>
    </article>
  );
}
