"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Moon, Radar, Sun, X } from "lucide-react";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { shortenAddress } from "@/lib/portfolio";
import { usePortfolio } from "@/lib/portfolio-store";

const THEME_STORAGE_KEY = "memewatch:theme";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard" },
  { href: "/trading", label: "Active" },
  { href: "/monitor", label: "Risk Alerts" },
  { href: "/inactive", label: "Dead Tokens" },
  { href: "/profit", label: "Gainers" },
  { href: "/loss", label: "Losers" },
] as const;

export function AppHeader() {
  const { walletAddress, isScanning } = usePortfolio();
  const pathname = usePathname();
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const isDark = document.documentElement.classList.contains("dark");
    setTheme(isDark ? "dark" : "light");
  }, []);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.classList.toggle("dark", next === "dark");
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage quota or privacy-mode errors.
    }
  }

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  const themeButton = (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border/80 bg-card text-muted-foreground transition-colors hover:bg-surface-elevated hover:text-foreground"
    >
      {theme === "dark" ? (
        <Sun className="size-4" aria-hidden="true" />
      ) : (
        <Moon className="size-4" aria-hidden="true" />
      )}
    </button>
  );

  const statusDot = (
    <>
      <span className="relative flex size-2 shrink-0" aria-hidden="true">
        {!isScanning && (
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-status-stable opacity-70 motion-reduce:animate-none" />
        )}
        <span
          className={`relative inline-flex size-2 rounded-full ${isScanning ? "bg-status-caution" : "bg-status-stable"}`}
        />
      </span>
      <span className="sr-only">{isScanning ? "Scanning" : "Monitoring"}</span>
    </>
  );

  const walletChip = walletAddress ? (
    <span
      title={isScanning ? "Scanning wallet…" : "Currently monitoring"}
      className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-border/80 bg-card px-3 py-1 text-xs font-medium text-muted-foreground tabular-nums lg:ml-2"
    >
      {statusDot}
      {shortenAddress(walletAddress)}
    </span>
  ) : null;

  return (
    <header className="sticky top-0 z-30 border-b border-border/70 bg-background/90 backdrop-blur-md">
      <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3.5 sm:px-6 lg:flex lg:flex-row lg:items-center lg:justify-between">
        <Link href="/" className="group flex min-w-0 items-center gap-2.5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary ring-1 ring-primary/30 transition-colors group-hover:bg-primary/20">
            <Radar className="size-4" />
          </span>
          <div className="min-w-0">
            <span className="block font-display text-base font-semibold tracking-tight text-foreground">
              Solana MemeWatch
            </span>
            <span className="block text-[11px] text-muted-foreground sm:text-xs">
              Your Solana portfolio. Monitored beyond the buy.
            </span>
          </div>
        </Link>

        <div className="flex items-center lg:hidden">
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                aria-label="Open navigation menu"
                className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-border/80 bg-card text-foreground transition-colors hover:bg-surface-elevated"
              >
                <Menu className="size-5" aria-hidden="true" />
              </button>
            </SheetTrigger>
            <SheetContent
              side="right"
              className="flex h-full w-full max-w-none flex-col gap-0 border-l-0 bg-background p-0 transition-transform sm:max-w-none [&>button:first-child]:hidden"
            >
              <SheetTitle className="sr-only">Navigation menu</SheetTitle>
              <SheetDescription className="sr-only">
                Switch pages, toggle theme, and check wallet monitoring status.
              </SheetDescription>
              <div className="flex items-center justify-end px-4 py-3.5 sm:px-6">
                <SheetClose asChild>
                  <button
                    type="button"
                    aria-label="Close navigation menu"
                    className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-border/80 bg-card text-foreground transition-colors hover:bg-surface-elevated"
                  >
                    <X className="size-5" aria-hidden="true" />
                  </button>
                </SheetClose>
              </div>
              <div className="flex flex-1 flex-col overflow-y-auto px-4 py-5 sm:px-6">
                <nav aria-label="Mobile navigation" className="flex flex-col gap-1.5">
                  {NAV_ITEMS.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMenuOpen(false)}
                      aria-current={isActive(item.href) ? "page" : undefined}
                      className={`flex items-center rounded-xl px-4 py-3.5 text-base font-medium transition-colors ${
                        isActive(item.href)
                          ? "bg-surface-elevated text-foreground ring-1 ring-border"
                          : "text-muted-foreground hover:bg-card hover:text-foreground"
                      }`}
                    >
                      {item.label}
                    </Link>
                  ))}
                </nav>

                <div className="mt-5 flex flex-col gap-4 border-t border-border/70 pt-5">
                  <div className="flex flex-col gap-2">
                    <span className="px-1 text-xs font-medium text-muted-foreground">
                      Monitored wallet
                    </span>
                    <div
                      title={isScanning ? "Scanning wallet…" : `Currently monitoring ${walletAddress}`}
                      className="flex w-full items-center gap-3 rounded-xl border border-border/80 bg-card px-4 py-3 text-sm"
                    >
                      {statusDot}
                      <span className="min-w-0 flex-1 truncate font-mono text-xs leading-5 font-medium text-foreground tabular-nums">
                        {walletAddress || "No wallet yet"}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={toggleTheme}
                    aria-pressed={theme === "light"}
                    aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-border/80 bg-card px-4 py-3 text-left transition-colors hover:bg-surface-elevated"
                  >
                    <span className="flex items-center gap-2.5 text-sm font-medium text-foreground">
                      {theme === "dark" ? (
                        <Sun className="size-4 text-muted-foreground" aria-hidden="true" />
                      ) : (
                        <Moon className="size-4 text-muted-foreground" aria-hidden="true" />
                      )}
                      <span>{theme === "dark" ? "Light mode" : "Dark mode"}</span>
                    </span>
                    <span
                      aria-hidden="true"
                      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${
                        theme === "light"
                          ? "border-primary/50 bg-primary/25"
                          : "border-border bg-surface-elevated"
                      }`}
                    >
                      <span
                        className={`inline-block size-3.5 rounded-full transition-transform ${
                          theme === "light"
                            ? "translate-x-4 bg-primary"
                            : "translate-x-0.5 bg-muted-foreground"
                        }`}
                      />
                    </span>
                  </button>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>

        <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
                isActive(item.href)
                  ? "bg-surface-elevated text-foreground ring-1 ring-border"
                  : "text-muted-foreground hover:bg-card hover:text-foreground"
              }`}
            >
              {item.label}
            </Link>
          ))}
          {walletChip}
          <span className="ml-1 inline-flex">{themeButton}</span>
        </nav>
      </div>
    </header>
  );
}
