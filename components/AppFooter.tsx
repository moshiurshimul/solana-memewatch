import { ArrowUpRight } from "lucide-react";

export function AppFooter() {
  return (
    <footer className="relative overflow-hidden bg-background/80">
      <div className="footer-beam" aria-hidden="true" />
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="space-y-1">
          <p className="font-display text-sm font-semibold text-foreground">Solana MemeWatch</p>
          <p>Post-buy portfolio monitoring for Solana. Evidence only — never buy or sell advice.</p>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>
            Data provided by{" "}
            <a
              href="https://www.coingecko.com?utm_source=solana-memewatch&utm_medium=referral"
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-0.5 font-medium text-foreground underline decoration-border underline-offset-4 transition-colors hover:text-primary hover:decoration-primary"
            >
              <span>CoinGecko</span>
              <ArrowUpRight
                className="size-3.5 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
                aria-hidden="true"
              />
            </a>
          </span>
          <span aria-hidden="true" className="text-border">
            ·
          </span>
          <span>
            On-chain data provided by{" "}
            <a
              href="https://www.geckoterminal.com?utm_source=solana-memewatch&utm_medium=referral"
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-0.5 font-medium text-foreground underline decoration-border underline-offset-4 transition-colors hover:text-primary hover:decoration-primary"
            >
              <span>GeckoTerminal</span>
              <ArrowUpRight
                className="size-3.5 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
                aria-hidden="true"
              />
            </a>
          </span>
        </div>
      </div>
    </footer>
  );
}
