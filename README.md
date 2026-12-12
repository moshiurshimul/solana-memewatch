<div align="center">
  <h1>Solana MemeWatch</h1>
  <p><strong>Your Solana portfolio. Monitored beyond the buy.</strong></p>
</div>

Solana MemeWatch is a read-only, post-buy portfolio monitoring web app for Solana meme coins. Paste any public Solana wallet address to inspect liquidity shifts, 1-hour order flow, net holder flow, and plain-English risk alerts—with no wallet connection, no transaction signing, no chart overload, and no buy/sell advice.

---

## Key Features

- **Read-Only Wallet Tracking:** Monitors any public base58 Solana wallet address (`32–44` characters) via server-side CoinGecko Pro Onchain APIs.
- **Strict Meme-Only Asset Filtering:** Automatically excludes native/wrapped `SOL`, stablecoins (`USDC`, `USDT`, `USDG`, `USDS`, `PYUSD`, `hyUSD`, etc.), tokenized stocks (`xStocks` / `PreStocks`), established/bridged majors (`Zcash`, `HYPE`, `BTC`, `ETH`, LSTs, DeFi governance tokens), and leveraged DeFi derivatives (`xZEC`, `SOL3X`, etc.) using canonical Solana mints, normalized ticker/name heuristics, and cached CoinGecko category checks.
- **Post-Buy Risk Signals (1-Hour Focus):**
  - **Liquidity Monitoring:** Measures 1-hour net LP flow (`add` vs `remove` events) via CoinGecko `liquidity_events` for `PumpSwap` and `Meteora DAMM v2` pools, and automatically falls back to saved 5-minute browser snapshots for other Solana DEXes (`Raydium`, `Orca`, `Meteora DLMM`, etc.).
  - **Multi-Signal Sell Pressure:** Combines **Price Drop** (1h + 6h confirmation), **Holder Flow** (`uniqueBuyers1h - uniqueSellers1h` paired with seller-to-buyer ratio), and **Sell Volume vs. Pool Liquidity** to classify each coin as `Stable`, `Caution`, `Risk`, or `High Risk`. Price drops alone never escalate to `Risk` or `High Risk`.
  - **Dead Coin Detection & Instant Revival:** Flags a token as `Dead` only when it has no indexed pool (`poolCount === 0`) or pool liquidity is under `$2,000` with `0` trades in the last hour. Any trade within the last hour immediately wakes the token back up.
  - **Holder Flow (1h) & Order Flow:** Displays net buyers/sellers (`+N net buyers in 1h` / `N net sellers in 1h`), 1h buy/sell trade split bar, and unique buyer/seller counts.
  - **Top-10 Wallet Concentration:** Highlights holder spread while filtering out known pools, vaults, programs, and burn addresses (informational only; never triggers risk alerts).
- **Dust Separation:** Meme holdings with a balance of `<= 1` token are grouped cleanly under the Dashboard **Dust** tab in compact rows and excluded from `All`, summary widgets, snapshots, and sub-pages.
- **Since Your Last Visit (`localStorage`):** Saves `baseline` and `latest` snapshots per wallet (with a 5-minute minimum comparison window) to summarize liquidity drops, increased selling pressure, recoveries, and newly inactive tokens.
- **Sub-Cent Price Formatting:** Displays micro-cap token prices, cost basis, and sub-cent holding values using CoinGecko-style subscript zero notation (e.g., `$0.0₄3456`) and muted `Not available` labels where cost basis is unknown.
- **Multi-Page Views & Theme Support:** Responsive layout with dark/light theme persistence (`memewatch:theme`) across 6 routes.

---

## How CoinGecko API is used

Solana MemeWatch uses the **CoinGecko Pro Onchain API** strictly server-side through a Next.js Route Handler (`/api/portfolio`), keeping `COINGECKO_API_KEY` completely hidden from the browser and caching wallet scans for 60 seconds:

- **Wallet Balances (`/onchain/wallets/{address}/balances?networks=solana`):** Fetches the user's full Solana portfolio USD value, native `SOL` price, SPL mint addresses, token balances, and `coingecko_coin_id` links.
- **Cost Basis & PnL (`/onchain/wallets/{address}/pnl?networks=solana`):** Derives each token's **Avg. buy price** and **Return since buy** from DEX purchase history (`total_buy_usd / total_buy_token_amount` with `average_buy_price_usd` fallback).
- **Pool Activity & Order Flow (`/onchain/networks/solana/tokens/{mint}/pools`):** Aggregates liquidity (`reserve_in_usd`), 1h/6h/24h price changes, 1h volume, 1h buy/sell counts, unique buyers/sellers (powering **Holder Flow (1h)** and the 1h order-flow bar), token icons, and DEX identifiers.
- **1-Hour Liquidity Flow (`/onchain/networks/solana/pools/{pool}/liquidity_events`):** Reads recent `add` and `remove` LP events on supported Solana DEXes (`PumpSwap` and `Meteora DAMM v2`) to compute 1-hour net liquidity changes, falling back cleanly to 5-minute browser snapshots on other DEXes.
- **Top-10 Holder Concentration (`/onchain/networks/solana/tokens/{mint}/top_holders`):** Calculates top-10 wallet concentration while filtering out liquidity pools, vaults, burn addresses, and program accounts.
- **Coin Categories (`/coins/{id}`):** Cached for 24 hours per listed `coingecko_coin_id` to reliably filter out non-meme assets (L1s, DeFi protocols, stablecoins, tokenized stocks, and leveraged derivatives).

---

## How Solana is used

Solana MemeWatch is built specifically as a **read-only, post-buy monitoring radar for Solana SPL meme-coin portfolios**—users only paste a public base58 Solana wallet address (`32–44` characters) with no wallet connection or transaction signing required:

- **SPL Mint & Asset Filtering:** Uses canonical Solana mint addresses and metadata rules to separate real Solana meme coins from native/wrapped `SOL`, Solana liquid staking tokens (`mSOL`, `JitoSOL`, `JupSOL`), Solana stablecoins (`USDC`, `USDT`, `USDG`, `USDS`, `PYUSD`, `hyUSD`), tokenized stocks (`xStocks` / `PreStocks`), bridged majors (`ZEC`, `HYPE`, `cbBTC`, `WETH`, `WBTC`), and leveraged DeFi derivatives (`xZEC`), while isolating tiny `<= 1` token balances into a dedicated **Dust** tab.
- **Solana DEX-Aware Monitoring:** Tracks activity across Solana DEX pools (`PumpSwap`, `Meteora DAMM v2`, `Raydium`, `Orca`, `Meteora DLMM`, `letsbonk.fun`, etc.), combining 1-hour liquidity changes, sell volume relative to pool depth, and 1-hour net unique buyer/seller flow (`Holder Flow (1h)`) into plain-English `Stable`, `Caution`, `Risk`, `High Risk`, and 1-hour `Dead` alerts.
- **SOL Valuation & On-Chain Explorer Links:** Displays each holding's value in both USD and `SOL`, provides one-click copy for case-sensitive SPL mint addresses, and links directly to each token's Solana page on GeckoTerminal.

---

## Pages & Routes

| Route | View | Description |
| :--- | :--- | :--- |
| `/` | **Dashboard** | Wallet input bar, 4 summary KPI cards, *Since Your Last Visit*, and *Post-Buy Monitor* (`All`, `High Risk`, `Risk`, `Caution`, `Stable`, `Dead`, `Dust`) |
| `/trading` | **Most Active Tokens** | Non-dust holdings with active 1-hour trades, sorted by trade count |
| `/monitor` | **Risk Alerts** | Live `High Risk`, `Risk`, `Caution`, and `Stable` holdings with status filter tabs |
| `/inactive` | **Dead Tokens** | Non-dust holdings with no indexed pool or `< $2,000` liquidity and zero 1h trades |
| `/profit` | **Gainers** | Non-dust holdings with positive 1-hour price change |
| `/loss` | **Losers** | Non-dust holdings with negative 1-hour price change |

---
## Screenshots

<p align="center">
  <img src="public/screenshots/dashboard-dark.png" alt="Solana MemeWatch Dashboard (Dark Mode)" width="48%" />
  <img src="public/screenshots/dashboard-light.png" alt="Solana MemeWatch Dashboard (Light Mode)" width="48%" />
</p>
<p align="center">
  <img src="public/screenshots/risk-alerts.png" alt="Post-Buy Risk Alerts and Order Flow" width="48%" />
  <img src="public/screenshots/last-visit.png" alt="Since Your Last Visit Snapshot Diff" width="48%" />
</p>

---

## Tech Stack

- **Framework:** Next.js `16.5` (App Router, Turbopack) & React `19`
- **Language:** TypeScript `7` (strict mode)
- **Styling & UI:** Tailwind CSS v4, `tw-animate-css`, Radix UI (`@radix-ui/react-dialog`), `lucide-react`
- **Data Provider:** [CoinGecko Pro Onchain API](https://docs.coingecko.com/reference/onchain-wallets-overview) (powered by GeckoTerminal)

---

## Architecture & API Key Security

All CoinGecko requests run **exclusively on the server**:

```text
Browser (Client Components)
  └─▶ GET /api/portfolio?address=<solana_address>   (app/api/portfolio/route.ts)
        └─▶ lib/coingecko.ts (Node.js runtime only)
              ├─ Validates base58 Solana address before making upstream calls
              ├─ Attaches COINGECKO_API_KEY via x-cg-pro-api-key header
              ├─ Caches wallet portfolios in memory for 60 seconds
              └─ Caches CoinGecko coin categories in memory for 24 hours
```

- `COINGECKO_API_KEY` is read strictly from server environment variables (`process.env.COINGECKO_API_KEY`) and is never prefixed with `NEXT_PUBLIC_`.
- The browser Network tab only sees `/api/portfolio?address=...` and sanitized JSON responses—never CoinGecko endpoints, headers, or stack traces.

---

## Project Structure

```text
app/
  api/portfolio/route.ts   # Server-only API route handler
  inactive/page.tsx        # Dead Tokens route
  loss/page.tsx            # Losers route
  monitor/page.tsx         # Risk Alerts route
  profit/page.tsx          # Gainers route
  trading/page.tsx         # Most Active Tokens route
  globals.css              # Tailwind v4 theme tokens & animations
  layout.tsx               # Root layout, fonts, theme init & PortfolioProvider
  page.tsx                 # Dashboard route
components/
  ui/                      # Button & Sheet primitives
  AppFooter.tsx            # Footer with CoinGecko & GeckoTerminal attribution
  AppHeader.tsx            # Sticky header, nav, wallet chip, mobile drawer, theme toggle
  CollectionPages.tsx      # Filtered collection page wrappers
  Dashboard.tsx            # Main dashboard view with status tabs & pagination
  DustTokenRow.tsx         # Compact low-light row for dust holdings (balance <= 1)
  GeckoTerminalIcon.tsx    # GeckoTerminal brand icon
  SinceLastVisit.tsx       # 5-minute baseline snapshot diff summary
  SummaryWidgets.tsx       # 4 animated KPI summary widgets
  TokenCard.tsx            # Full monitoring card for active/dead holdings
  TokenCollectionPage.tsx  # Shared layout for sub-pages
  TokenGridSkeleton.tsx    # Shimmer loading placeholders
  WalletInputBar.tsx       # Solana wallet address search pill
lib/
  coingecko.ts             # Server-only CoinGecko client, caching & meme filtering
  portfolio-store.tsx      # Client React context & localStorage snapshot sync
  portfolio.ts             # Pure classification, risk scoring, summary & formatting rules
  storage.ts               # Browser localStorage helpers
  utils.ts                 # Classname merge helper
public/
  favicon.ico              # Radar app favicon (32x32, 48x48)
  icon.svg                 # Radar app SVG icon
```

---

## Getting Started

### Prerequisites
- **Node.js** 20+ (or **Bun**)
- A **CoinGecko Pro API key** *(Analyst plan or above is required by CoinGecko for wallet PnL cost basis and top-holder endpoints)*

### 1. Install dependencies
```bash
bun install
# or
npm install
```

### 2. Configure environment variables
Create a `.env.local` file in the project root (already ignored by `.gitignore`):

```env
COINGECKO_API_KEY=your_coingecko_pro_api_key_here
```

### 3. Run the development server
```bash
bun dev
# or
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 4. Typecheck & Production Build
```bash
npm run typecheck
npm run build
npm run start
```

When deploying to a hosting platform (Vercel, Railway, VPS, etc.), configure `COINGECKO_API_KEY` in the platform's server environment variables.

---
## Live Demo & Quick Test

- **Live App:** [https://SOLMemeWatch.vercel.app/](https://solmemewatch.vercel.app/)


## Data Attribution & Disclaimer

- Market, wallet, and token data provided by [CoinGecko](https://coingecko.com).
- On-chain DEX pool, liquidity, and order-flow data provided by [GeckoTerminal](https://geckoterminal.com).
- Solana MemeWatch provides post-buy portfolio evidence only and does **not** offer financial, investment, or trading advice.

## License
Distributed under the MIT License. See LICENSE for more information.
