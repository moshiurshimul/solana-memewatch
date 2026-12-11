import { type AssetType, type TokenMetrics } from "./portfolio";

/**
 * Server-only CoinGecko client.
 * The API key stays in this process: never send it to the browser.
 * Docs: https://docs.coingecko.com/reference/onchain-wallets-overview
 */

const API_BASE = "https://pro-api.coingecko.com/api/v3";
const NETWORK = "solana";
const CACHE_TTL_MS = 60_000;
const MAX_TOKENS = 60;
/** The largest tokens get full market detail; smaller ones get pool data only. */
const FULL_DETAIL_TOKENS = 20;
/** Balance pages read at most, so a spam-filled wallet cannot stall the scan. */
const MAX_BALANCE_PAGES = 5;
const CONCURRENCY = 5;

export class WalletDataError extends Error {
  code: "missing-key" | "upstream";
  status: number | null;

  constructor(code: "missing-key" | "upstream", status: number | null = null) {
    super(code === "missing-key" ? "COINGECKO_API_KEY is not set" : "CoinGecko request failed");
    this.name = "WalletDataError";
    this.code = code;
    this.status = status;
  }
}

type JsonRecord = Record<string, unknown>;

const asRecord = (value: unknown): JsonRecord =>
  typeof value === "object" && value !== null ? (value as JsonRecord) : {};

const num = (value: unknown): number => {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "string") {
    const parsed = Number.parseFloat(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
};

const numOrNull = (value: unknown): number | null => {
  if (value === null || value === undefined) return null;
  const parsed = num(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const str = (value: unknown): string => (typeof value === "string" ? value : "");

/* ---------------------------------------------------------------- *
 * Asset classification
 * ---------------------------------------------------------------- */

/**
 * Exact canonical Solana mint addresses for SOL, major stablecoins, LSTs,
 * and established/bridged non-meme tokens. Immune to ticker spoofing or
 * missing CoinGecko coin IDs.
 */
const KNOWN_MINT_TYPES = new Map<string, AssetType>([
  // Wrapped SOL
  ["So11111111111111111111111111111111111111112", "sol"],
  // Stablecoins
  ["EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", "stable"], // USDC
  ["Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB", "stable"], // USDT
  ["2u1tszSeqZ3qBWF3uNGPFc8TzMk2tdiwknnRMWGWjGWH", "stable"], // USDG
  ["2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo", "stable"], // PYUSD
  ["USDSwr9ApdHk5bvJKMjzff41FfuX8bSxdKcR81vTwcA", "stable"], // USDS
  ["USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB", "stable"], // USD1
  ["DEkqHyPN7GMRJ5cArtQFAWefqbZb33Hyf6s5iCwjEonT", "stable"], // USDe
  ["HzwqbKZw8HxMN6bF2yFZNrht3c2iXXzpKcFu7uBEDKtr", "stable"], // EURC
  // LSTs, bridged majors & established Solana infrastructure
  ["mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So", "major"], // mSOL
  ["J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn", "major"], // JitoSOL
  ["jupSoLaHXQiZZTSfEWMTRRgpnyFm8f6sZdosWBjx93v", "major"], // JupSOL
  ["A7bdiYdS5GjqGFtxf17ppRHtDKPkkRqbKtR27dxvQXaS", "major"], // ZEC (OmniBridge)
  ["FgLfLhT3QoPWynZ53L3KUUsPhspWbdPUfMtmPfezXci6", "major"], // xZEC (Hylo 3x Leveraged ZEC)
  ["u5hN4VEkYTs261y8gkxpiuZHFTrtt44b1bo9UfPy8D6", "major"], // HYPE (Wormhole/NTT)
  ["AjeNM6LRauM1Y5Q6epsqJBNV6Q4Dvx3EfZkjCRQS83M3", "major"], // HYPE (Solana)
  ["cbbtcf3aa214zXHbiAZQwf4122FBYbraNdFqgw4iMij", "major"], // cbBTC
  ["7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs", "major"], // WETH (Portal)
  ["3NZ9JMVBmGAqocybic2c7LQCJScmgsAZ6vQqTDzcqmJh", "major"], // WBTC (Portal)
  ["JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN", "major"], // JUP
  ["4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R", "major"], // RAY
  ["orcaEKTdK7LKz57vaAYr9QeNsVEPfiu6QeMU1kektZE", "major"], // ORCA
  ["HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3", "major"], // PYTH
  ["jtojtomepa8beP8AuQc6eXt5FriJwfFMwQx2v2f9mCL", "major"], // JTO
]);

const STABLE_SYMBOLS = new Set([
  "USDC",
  "USDT",
  "USDG",
  "USDS",
  "USD1",
  "PYUSD",
  "USDE",
  "SUSDE",
  "FDUSD",
  "DAI",
  "SDAI",
  "USDD",
  "USDH",
  "USDY",
  "UXD",
  "USDR",
  "TUSD",
  "BUSD",
  "GUSD",
  "LUSD",
  "FRAX",
  "SFRAX",
  "CRVUSD",
  "GHO",
  "RLUSD",
  "AUSD",
  "EURC",
  "EURS",
  "EUROC",
  "AEUR",
  "USD0",
  "USDL",
  "USDO",
  "USDB",
  "USDP",
  "CUSD",
  "ZUSD",
  "HYUSD",
  "SHYUSD",
  "EHYUSD",
  "BUIDL",
  "OUSG",
  "USTB",
]);

const STABLE_COIN_IDS = new Set([
  "usd-coin",
  "tether",
  "global-dollar",
  "paypal-usd",
  "usds",
  "usd1-wlfi",
  "ethena-usde",
  "ethena-staked-usde",
  "first-digital-usd",
  "dai",
  "savings-dai",
  "usdd",
  "usdh",
  "ondo-us-dollar-yield",
  "uxd-stablecoin",
  "eurc",
  "euro-coin",
  "stasis-eurs",
  "true-usd",
  "binance-usd",
  "gemini-dollar",
  "liquity-usd",
  "frax",
  "staked-frax",
  "crvusd",
  "gho",
  "ripple-usd",
  "agora-dollar",
  "usual-usd",
  "paxos-standard",
  "blackrock-usd-institutional-digital-liquidity-fund",
]);

/**
 * Wrapped majors, liquid staking tokens, infrastructure coins, and established
 * assets bridged onto Solana. These are not meme coins.
 */
const NON_MEME_SYMBOLS = new Set([
  "SOL",
  "WSOL",
  "ETH",
  "WETH",
  "WBTC",
  "CBBTC",
  "BTC",
  "TBTC",
  "LBTC",
  "SOLVBTC",
  "ZBTC",
  "MSOL",
  "JITOSOL",
  "JUPSOL",
  "BSOL",
  "HSOL",
  "BNSOL",
  "STSOL",
  "VSOL",
  "DSOL",
  "HUBSOL",
  "LAINESOL",
  "SCNSOL",
  "CGNTSOL",
  "INF",
  "JUP",
  "RAY",
  "PYTH",
  "JTO",
  "ORCA",
  "RENDER",
  "RNDR",
  "KMNO",
  "DRIFT",
  "TNSR",
  "MPLX",
  "CLOUD",
  "ZEUS",
  "GST",
  "HNT",
  "MOBILE",
  "IOT",
  "GRASS",
  "AKT",
  "AR",
  "TAO",
  // Established assets & bridged L1/L2/DeFi tokens (e.g. Zcash, Hyperliquid).
  "HYPE",
  "WHYPE",
  "KHYPE",
  "ZEC",
  "ZCASH",
  "WZEC",
  "DOGE",
  "LTC",
  "BCH",
  "XRP",
  "XLM",
  "ADA",
  "DOT",
  "AVAX",
  "MATIC",
  "POL",
  "LINK",
  "UNI",
  "ATOM",
  "NEAR",
  "FIL",
  "ICP",
  "HBAR",
  "ALGO",
  "AAVE",
  "MKR",
  "CRV",
  "LDO",
  "SNX",
  "COMP",
  "SUSHI",
  "GRT",
  "INJ",
  "SEI",
  "TIA",
  "OP",
  "ARB",
  "SUI",
  "APT",
  "TON",
  "TRX",
  "BNB",
  "SHIB",
  "PEPE",
  "ETC",
  "XMR",
  "DASH",
  "XTZ",
  "ENA",
  "ONDO",
  "ZRO",
  "EIGEN",
  "STRK",
  "KAS",
  "FTM",
  "RUNE",
  "VET",
  "GALA",
  "IMX",
  "SAND",
  "MANA",
  "AXS",
  "CRO",
  "OKB",
  "FET",
  "WLD",
  "BLUR",
  "DYDX",
  "GMX",
  "PENDLE",
  "BERA",
  "MOVE",
]);

/** CoinGecko ids for established assets, including wrapped or renamed tickers. */
const ESTABLISHED_COIN_IDS = new Set([
  "hyperliquid",
  "zcash",
  "solana",
  "wrapped-solana",
  "marinade-staked-sol",
  "jito-staked-sol",
  "blaze-staked-sol",
  "jupiter-staked-sol",
  "jupiter-exchange-solana",
  "raydium",
  "orca",
  "pyth-network",
  "jito-governance-token",
  "render-token",
  "kamino",
  "drift-protocol",
  "tensor",
  "metaplex",
  "sanctum-2",
  "zeus-network",
  "wormhole",
  "helium",
  "grass",
  "io-net",
  "akash-network",
  "arweave",
  "bittensor",
  "dogecoin",
  "litecoin",
  "bitcoin-cash",
  "ripple",
  "cardano",
  "polkadot",
  "avalanche-2",
  "chainlink",
  "uniswap",
  "cosmos",
  "stellar",
  "tron",
  "binancecoin",
  "shiba-inu",
  "pepe",
  "near",
  "the-open-network",
  "sui",
  "aptos",
  "internet-computer",
  "hedera-hashgraph",
  "algorand",
  "filecoin",
  "aave",
  "matic-network",
  "polygon-ecosystem-token",
  "ethereum",
  "wrapped-bitcoin",
  "coinbase-wrapped-btc",
  "bitcoin",
  "monero",
  "dash",
  "ethereum-classic",
  "tezos",
  "ethena",
  "ondo-finance",
  "layerzero",
  "eigenlayer",
  "starknet",
  "zksync",
  "celestia",
  "injective-protocol",
  "sei-network",
  "kaspa",
  "fantom",
  "sonic-3",
  "thorchain",
  "vechain",
  "gala",
  "immutable-x",
  "the-sandbox",
  "decentraland",
  "axie-infinity",
  "crypto-com-chain",
  "okb",
  "fetch-ai",
  "worldcoin-wld",
  "blur",
  "dydx-chain",
  "gmx",
  "pendle",
  "berachain-bera",
  "story-ip",
  "movement",
]);

/**
 * Tokenised stocks on Solana sometimes use the plain ticker instead of the
 * "x" suffix, for example NVDA or AAPL. They are not meme coins.
 */
const STOCK_SYMBOLS = new Set([
  "AAPL",
  "AMD",
  "AMZN",
  "ARM",
  "AVGO",
  "BABA",
  "BRKB",
  "COIN",
  "CRCL",
  "CRM",
  "DIS",
  "GOOG",
  "GOOGL",
  "HOOD",
  "INTC",
  "JPM",
  "META",
  "MSFT",
  "MSTR",
  "MU",
  "NFLX",
  "NKE",
  "NVDA",
  "ORCL",
  "PLTR",
  "PYPL",
  "QCOM",
  "QQQ",
  "SHOP",
  "SMCI",
  "SPY",
  "TSLA",
  "TSM",
  "UBER",
  "V",
  "WMT",
  "XOM",
]);

function normalizeSymbol(symbol: string): string {
  return symbol
    .trim()
    .toUpperCase()
    .replace(/[._-](E|WH|SO|SOL|ETH|BSC|AXL|PORTAL)$/i, "");
}

function isStableSymbol(symbol: string, priceUsd: number): boolean {
  const upper = normalizeSymbol(symbol);
  if (STABLE_SYMBOLS.has(upper)) return true;
  if (upper.startsWith("W") && STABLE_SYMBOLS.has(upper.slice(1))) return true;
  if (upper.startsWith("AXL") && STABLE_SYMBOLS.has(upper.slice(3))) return true;
  if (upper.startsWith("SO") && STABLE_SYMBOLS.has(upper.slice(2))) return true;
  if (/^(USD[A-Z0-9]{1,2}|[A-Z]{1,2}USD)$/.test(upper) && priceUsd >= 0.97 && priceUsd <= 1.03) {
    return true;
  }
  return false;
}

function isEstablishedSymbol(symbol: string): boolean {
  const upper = normalizeSymbol(symbol);
  if (NON_MEME_SYMBOLS.has(upper)) return true;
  // Wormhole and other bridges prefix a wrapped major with W, as in WDOGE or WHYPE.
  if (upper.startsWith("W") && NON_MEME_SYMBOLS.has(upper.slice(1))) return true;
  // Leveraged / synthetic derivatives like Hylo xAssets (xZEC, xSOL, xBTC, xETH, xHYPE).
  if (upper.startsWith("X") && NON_MEME_SYMBOLS.has(upper.slice(1))) return true;
  if (upper.startsWith("AXL") && NON_MEME_SYMBOLS.has(upper.slice(3))) return true;

  // Leveraged & derivative tickers tied to an established asset (SOL3X, 3XSOL, ETH2X-FLI, SOLBULL, BTC-PERP).
  const strippedDerivatives = upper
    .replace(/-(?:FLI|PERP|BULL|BEAR|LONG|SHORT)$/, "")
    .replace(/^(?:10|[2-9])X[-_]?/, "")
    .replace(/[-_]?(?:10|[2-9])X$/, "")
    .replace(/(?:BULL|BEAR|LONG|SHORT)$/, "");
  if (strippedDerivatives !== upper && NON_MEME_SYMBOLS.has(strippedDerivatives)) {
    return true;
  }

  return false;
}

function classifyAssetStatic(
  symbol: string,
  name: string,
  coinId: string | null,
  mint = "",
  priceUsd = 0,
): AssetType {
  const knownMintType = mint ? KNOWN_MINT_TYPES.get(mint) : undefined;
  if (knownMintType) return knownMintType;

  const upper = normalizeSymbol(symbol);
  const lowerCoinId = coinId?.toLowerCase() ?? "";
  const haystack = `${name} ${lowerCoinId}`.toLowerCase();

  if (isStableSymbol(symbol, priceUsd)) return "stable";
  if (lowerCoinId && STABLE_COIN_IDS.has(lowerCoinId)) return "stable";
  if (
    /\b(usd coin|tether usd|global dollar|paypal usd|first digital usd|ethena usde|euro coin|world liberty financial usd|hylo usd)\b/.test(
      haystack,
    )
  ) {
    return "stable";
  }

  if (haystack.includes("xstock")) return "xstock";
  // Tokenised stocks from other issuers use their own label.
  if (haystack.includes("backpack securities")) return "xstock";
  if (haystack.includes("prestock") || haystack.includes("pre-stock")) return "xstock";
  if (haystack.includes("ondo tokenized")) return "xstock";
  // Tokenised stocks use a lower-case "x" suffix, such as AAPLx or TSLAx.
  if (/^[A-Z]{2,5}x$/.test(symbol)) return "xstock";
  if (STOCK_SYMBOLS.has(upper)) return "xstock";

  if (isEstablishedSymbol(symbol)) return "major";
  if (lowerCoinId && ESTABLISHED_COIN_IDS.has(lowerCoinId)) return "major";
  // Names such as "Wormhole Dogecoin", "Zcash", "Hyperliquid", or leveraged DeFi derivatives.
  if (
    /\b(dogecoin|zcash|hyperliquid|wrapped sol|wrapped ether|wrapped bitcoin|coinbase wrapped btc)\b/.test(
      haystack,
    )
  ) {
    return "major";
  }
  if (
    /\b(leveraged|hylo|flexible leverage|perpetual|synthetic|yield[- ]bearing|liquid staking|staked sol|restaked)\b/.test(
      haystack,
    ) ||
    /\b(?:10|[2-9])x\s+(?:long|short|leveraged|sol|solana|btc|bitcoin|eth|ethereum|zec|zcash|hype|hyperliquid)\b/.test(
      haystack,
    ) ||
    /\b(?:long|short)\s+(?:sol|solana|btc|bitcoin|eth|ethereum|zec|zcash|hype|hyperliquid)\b/.test(
      haystack,
    )
  ) {
    return "major";
  }

  return "meme";
}

/* ---------------------------------------------------------------- *
 * CoinGecko category fallback for listed tokens
 * ---------------------------------------------------------------- */

const CATEGORY_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const coinCategoryCache = new Map<string, { expiresAt: number; assetType: AssetType }>();

function classifyFromCategories(categories: string[]): AssetType {
  if (categories.length === 0) return "meme";
  const joined = categories.join(" | ");
  if (
    /stablecoin|fiat-backed|usd stablecoin|eur stablecoin|crypto-backed stablecoin|algorithmic stablecoin/i.test(
      joined,
    )
  ) {
    return "stable";
  }
  if (/tokenized stock|tokenized equities|xstocks|tokenized commodities/i.test(joined)) {
    return "xstock";
  }
  if (
    /leveraged token|decentralized leveraged|derivatives|perpetuals|liquid staking|restaking|yield-bearing/i.test(
      joined,
    )
  ) {
    return "major";
  }
  if (/meme|pump\.fun|dog-themed|cat-themed|frog-themed|politifi|4chan-themed|celebrity-themed|moonshot/i.test(joined)) {
    return "meme";
  }
  // If CoinGecko assigned at least one specific non-meme sector category, exclude as established/major.
  const hasSectorCategory = categories.some((category) => !/ecosystem$/i.test(category.trim()));
  return hasSectorCategory ? "major" : "meme";
}

async function resolveListedAssetType(coinId: string): Promise<AssetType> {
  const key = coinId.toLowerCase();
  const now = Date.now();
  const cached = coinCategoryCache.get(key);
  if (cached && cached.expiresAt > now) return cached.assetType;

  try {
    const json = await apiGet(`/coins/${encodeURIComponent(coinId)}`, {
      localization: "false",
      tickers: "false",
      market_data: "false",
      sparkline: "false",
    });
    const rawCategories = asRecord(json).categories;
    const categories = Array.isArray(rawCategories)
      ? rawCategories.filter((entry): entry is string => typeof entry === "string" && entry.trim().length > 0)
      : [];
    const assetType = classifyFromCategories(categories);
    coinCategoryCache.set(key, { expiresAt: now + CATEGORY_CACHE_TTL_MS, assetType });

    if (coinCategoryCache.size > 1000) {
      for (const [cachedId, entry] of coinCategoryCache) {
        if (entry.expiresAt <= now) coinCategoryCache.delete(cachedId);
      }
    }
    return assetType;
  } catch {
    // Fail open to meme if CoinGecko coin metadata lookup fails so scans never stall.
    return "meme";
  }
}

/* ---------------------------------------------------------------- *
 * HTTP
 * ---------------------------------------------------------------- */

async function apiGet(path: string, params: Record<string, string | number>): Promise<unknown> {
  const key = process.env.COINGECKO_API_KEY?.trim();
  if (!key) throw new WalletDataError("missing-key");

  const url = new URL(`${API_BASE}${path}`);
  for (const [name, value] of Object.entries(params)) url.searchParams.set(name, String(value));

  const response = await fetch(url, {
    headers: { accept: "application/json", "x-cg-pro-api-key": key },
    cache: "no-store",
  });

  if (!response.ok) {
    console.error(`[memewatch] CoinGecko ${response.status} on ${path}`);
    throw new WalletDataError("upstream", response.status);
  }

  return response.json();
}

/* ---------------------------------------------------------------- *
 * Shapes
 * ---------------------------------------------------------------- */

interface BalanceRow {
  mint: string;
  symbol: string;
  name: string;
  native: boolean;
  coinId: string | null;
  balance: number;
  priceUsd: number;
  usdValue: number;
  change24hPct: number;
}

interface MarketData {
  poolAddress: string | null;
  poolCount: number;
  poolAddresses: string[];
  liquidityEventPools: string[];
  imageUrl?: string;
  priceUsd: number;
  change1hPct: number;
  change6hPct: number;
  change24hPct: number;
  liquidityUsd: number;
  liquidityChange1hPct: number | null;
  volume1hUsd: number;
  buys1h: number;
  sells1h: number;
  uniqueBuyers1h: number;
  uniqueSellers1h: number;
  top10HolderPct: number | null;
}

const EMPTY_MARKET: MarketData = {
  poolAddress: null,
  poolCount: 0,
  poolAddresses: [],
  liquidityEventPools: [],
  priceUsd: 0,
  change1hPct: 0,
  change6hPct: 0,
  change24hPct: 0,
  liquidityUsd: 0,
  liquidityChange1hPct: null,
  volume1hUsd: 0,
  buys1h: 0,
  sells1h: 0,
  uniqueBuyers1h: 0,
  uniqueSellers1h: 0,
  top10HolderPct: null,
};

export interface WalletPortfolio {
  walletAddress: string;
  totalUsd: number;
  /** Full wallet value, including SOL, stables and xStocks. */
  totalWalletValueUsd: number;
  /** Sum of known unrealized PnL for meme coins. Null when no cost basis exists. */
  totalMemeUnrealizedPnlUsd: number | null;
  solPriceUsd: number;
  holdings: TokenMetrics[];
  fetchedAtMs: number;
  tokenCount: number;
  truncated: boolean;
}

/* ---------------------------------------------------------------- *
 * Wallet balances
 * ---------------------------------------------------------------- */

async function fetchBalances(address: string): Promise<{ totalUsd: number; rows: BalanceRow[] }> {
  const rows: BalanceRow[] = [];
  let totalUsd = 0;

  // Small coins are easy to miss, so read every page the wallet returns.
  for (let page = 1; page <= MAX_BALANCE_PAGES; page += 1) {
    const json = await apiGet(`/onchain/wallets/${address}/balances`, {
      networks: NETWORK,
      per_page: 100,
      page,
    });

    const attributes = asRecord(asRecord(asRecord(json).data).attributes);
    const pageRows = Array.isArray(attributes.balances) ? attributes.balances : [];
    if (page === 1) totalUsd = num(attributes.total_value_usd);

    for (const entry of pageRows) {
      const row = asRecord(entry);
      const mint = str(row.address);
      const rawBalance = row.balance !== null ? num(row.balance) : num(row.balance_raw);
      rows.push({
        mint,
        symbol: str(row.symbol) || mint.slice(0, 4).toUpperCase(),
        name: str(row.name) || str(row.symbol),
        native: str(row.token_type) === "native",
        coinId: typeof row.coingecko_coin_id === "string" ? row.coingecko_coin_id : null,
        balance: rawBalance,
        priceUsd: num(row.price_usd),
        usdValue: num(row.value_usd),
        change24hPct: num(row.h24_price_change_percentage),
      } satisfies BalanceRow);
    }

    const totalHoldings = num(attributes.total_holdings);
    if (pageRows.length < 100) break;
    if (totalHoldings > 0 && rows.length >= totalHoldings) break;
  }

  return { totalUsd, rows };
}

/* ---------------------------------------------------------------- *
 * Market data per token
 * ---------------------------------------------------------------- */

async function fetchPools(mint: string): Promise<Partial<MarketData>> {
  const json = await apiGet(`/onchain/networks/${NETWORK}/tokens/${mint}/pools`, {
    include: "base_token,quote_token",
    page: 1,
  });

  const pools = Array.isArray(asRecord(json).data) ? (asRecord(json).data as unknown[]) : [];
  if (pools.length === 0) return {};

  let liquidityUsd = 0;
  let volume1hUsd = 0;
  let buys1h = 0;
  let sells1h = 0;
  let uniqueBuyers1h = 0;
  let uniqueSellers1h = 0;
  const poolAddresses: string[] = [];
  const liquidityEventPools: string[] = [];

  for (const entry of pools) {
    const entryRecord = asRecord(entry);
    const attributes = asRecord(entryRecord.attributes);
    const dexId = str(asRecord(asRecord(asRecord(entryRecord.relationships).dex).data).id).toLowerCase();
    const reserve = num(attributes.reserve_in_usd);
    liquidityUsd += reserve;
    volume1hUsd += num(asRecord(attributes.volume_usd).h1);

    const h1 = asRecord(asRecord(attributes.transactions).h1);
    buys1h += num(h1.buys);
    sells1h += num(h1.sells);
    uniqueBuyers1h += num(h1.buyers);
    uniqueSellers1h += num(h1.sellers);

    const address = str(attributes.address);
    if (address) {
      poolAddresses.push(address);
      if (!dexId || LIQUIDITY_EVENT_DEXES.has(dexId)) {
        liquidityEventPools.push(address);
      }
    }
  }

  // The first pool is the deepest one: take price movement from it.
  const topAttributes = asRecord(asRecord(pools[0]).attributes);
  const priceChanges = asRecord(topAttributes.price_change_percentage);

  const included = Array.isArray(asRecord(json).included) ? (asRecord(json).included as unknown[]) : [];
  let imageUrl: string | undefined;
  for (const entry of included) {
    const attributes = asRecord(asRecord(entry).attributes);
    if (str(attributes.address) === mint) {
      imageUrl = str(attributes.image_url) || undefined;
      break;
    }
  }

  return {
    poolAddress: str(topAttributes.address) || null,
    poolCount: pools.length,
    poolAddresses,
    liquidityEventPools,
    imageUrl,
    priceUsd: num(topAttributes.token_price_usd) || num(topAttributes.base_token_price_usd),
    change1hPct: num(priceChanges.h1),
    change6hPct: num(priceChanges.h6),
    change24hPct: num(priceChanges.h24),
    liquidityUsd,
    volume1hUsd,
    buys1h,
    sells1h,
    uniqueBuyers1h,
    uniqueSellers1h,
  };
}

async function fetchTopHolders(mint: string, poolAddresses: string[]): Promise<number | null> {
  const json = await apiGet(`/onchain/networks/${NETWORK}/tokens/${mint}/top_holders`, {
    holders: 10,
  });

  const holders = asRecord(asRecord(asRecord(json).data).attributes).holders;
  if (!Array.isArray(holders) || holders.length === 0) return null;

  const pools = new Set(poolAddresses);
  let total = 0;
  for (const entry of holders) {
    const holder = asRecord(entry);
    const address = str(holder.address);
    const label = str(holder.label);
    // Pools, burns and treasuries are not holder concentration.
    if (pools.has(address)) continue;
    if (/pool|burn|treasury|program|vault|liquidity/i.test(label)) continue;
    total += num(holder.percentage);
  }
  return total > 0 ? total : null;
}

/* ---------------------------------------------------------------- *
 * 1-hour liquidity change from pool liquidity events
 * ---------------------------------------------------------------- */

const LIQUIDITY_FLOW_WINDOW_MS = 60 * 60 * 1000;
/** CoinGecko tracks Solana pool liquidity_events only for PumpSwap and Meteora DAMM v2. */
const LIQUIDITY_EVENT_DEXES = new Set(["pumpswap", "meteora-damm-v2"]);

interface LiquidityFlow {
  addedUsd: number;
  removedUsd: number;
}

async function fetchPoolLiquidityFlow(
  poolAddress: string,
  cutoffMs: number,
): Promise<LiquidityFlow> {
  let addedUsd = 0;
  let removedUsd = 0;
  let cursor: string | null = null;

  for (let page = 0; page < 2; page += 1) {
    const params: Record<string, string | number> = { per_page: 50 };
    if (cursor) params.cursor = cursor;

    const json = await apiGet(`/onchain/networks/${NETWORK}/pools/${poolAddress}/liquidity_events`, params);
    const root = asRecord(json);
    const events = Array.isArray(root.data) ? (root.data as unknown[]) : [];
    if (events.length === 0) break;

    let oldestEventTime = Number.POSITIVE_INFINITY;
    for (const entry of events) {
      const attributes = asRecord(asRecord(entry).attributes);
      const kind = str(attributes.kind) || str(attributes.type) || str(attributes.event_type);
      const amount = num(attributes.volume_in_usd) || num(attributes.amount_usd);
      const time = Date.parse(
        str(attributes.block_timestamp) || str(attributes.timestamp) || str(attributes.created_at),
      );
      if (Number.isFinite(time) && time < oldestEventTime) oldestEventTime = time;
      if (!Number.isFinite(time) || time < cutoffMs || amount <= 0) continue;
      if (kind === "add") addedUsd += amount;
      else if (kind === "remove") removedUsd += amount;
    }

    const nextCursor = str(asRecord(root.meta).next_cursor);
    if (!nextCursor || oldestEventTime < cutoffMs) break;
    cursor = nextCursor;
  }

  return { addedUsd, removedUsd };
}

/**
 * Liquidity change for the last 60 minutes:
 * net LP flow = adds - removes, and the percentage compares that flow with the
 * liquidity the pool had one hour ago (current liquidity - net flow).
 */
async function fetchLiquidityChange1h(
  poolAddresses: string[],
  currentLiquidityUsd: number,
): Promise<number | null> {
  if (poolAddresses.length === 0 || currentLiquidityUsd <= 0) return null;

  const cutoffMs = Date.now() - LIQUIDITY_FLOW_WINDOW_MS;
  const results = await Promise.allSettled(
    poolAddresses.map((poolAddress) => fetchPoolLiquidityFlow(poolAddress, cutoffMs)),
  );

  let addedUsd = 0;
  let removedUsd = 0;
  let succeeded = 0;
  for (const result of results) {
    if (result.status !== "fulfilled") continue;
    succeeded += 1;
    addedUsd += result.value.addedUsd;
    removedUsd += result.value.removedUsd;
  }

  if (succeeded === 0) return null;
  const netLpFlowUsd = addedUsd - removedUsd;
  const previousLiquidityUsd = currentLiquidityUsd - netLpFlowUsd;
  if (previousLiquidityUsd <= 0) return null;
  return (netLpFlowUsd / previousLiquidityUsd) * 100;
}

async function fetchMarket(mint: string, light = false): Promise<MarketData> {
  const poolData = await fetchPools(mint).catch(() => ({}) as Partial<MarketData>);
  const poolAddresses = poolData.poolAddresses ?? [];
  const liquidityEventPools = poolData.liquidityEventPools ?? [];
  const liquidityUsd = poolData.liquidityUsd ?? 0;

  // Small holdings only need pool data to show whether they still trade.
  if (light) return { ...EMPTY_MARKET, ...poolData };

  // The holder concentration and liquidity lookups are optional: a failure there
  // must not lose pool data.
  const [holders, liquidityChange] = await Promise.allSettled([
    fetchTopHolders(mint, poolAddresses),
    fetchLiquidityChange1h(liquidityEventPools, liquidityUsd),
  ]);

  return {
    ...EMPTY_MARKET,
    ...poolData,
    top10HolderPct: holders.status === "fulfilled" ? holders.value : null,
    liquidityChange1hPct: liquidityChange.status === "fulfilled" ? liquidityChange.value : null,
  };
}

/* ---------------------------------------------------------------- *
 * Cost basis and unrealized PnL for the wallet
 * ---------------------------------------------------------------- */

interface CostBasis {
  avgBuyPriceUsd: number | null;
  unrealizedPnlUsd: number | null;
}

const NO_COST_BASIS: CostBasis = { avgBuyPriceUsd: null, unrealizedPnlUsd: null };

/**
 * CoinGecko does not return an average buy price or a return-since-buy figure
 * we can trust on every token. Average buy is dollars spent divided by tokens
 * bought. A zero or missing buy total means the wallet never bought this token
 * on a DEX (airdrop or transfer), so both figures stay unknown.
 */
function costBasisFromStats(row: JsonRecord): CostBasis {
  const buyUsd = num(row.total_buy_usd);
  const buyAmount = num(row.total_buy_token_amount);
  const quotedAverage = numOrNull(row.average_buy_price_usd);
  const averageBuy =
    buyUsd > 0 && buyAmount > 0
      ? buyUsd / buyAmount
      : quotedAverage !== null && quotedAverage > 0
        ? quotedAverage
        : null;
  if (averageBuy === null || averageBuy <= 0) return NO_COST_BASIS;

  return {
    avgBuyPriceUsd: averageBuy,
    unrealizedPnlUsd: numOrNull(row.unrealized_pnl_usd),
  };
}

async function fetchWalletCostBasis(address: string): Promise<Map<string, CostBasis>> {
  const byMint = new Map<string, CostBasis>();
  const perPage = 300;
  const maxPages = 5;

  for (let page = 1; page <= maxPages; page += 1) {
    let json: unknown;
    try {
      json = await apiGet(`/onchain/wallets/${address}/pnl`, {
        networks: NETWORK,
        per_page: perPage,
        page,
        sort: "total_buy_usd_desc",
      });
    } catch (error) {
      if (page === 1) throw error;
      console.error(`[memewatch] wallet PnL page ${page} failed`, error);
      break;
    }
    const attributes = asRecord(asRecord(asRecord(json).data).attributes);
    const stats = attributes.token_stats;
    if (!Array.isArray(stats) || stats.length === 0) break;

    for (const entry of stats) {
      const row = asRecord(entry);
      const network = str(row.network).toLowerCase();
      if (network && network !== NETWORK && network !== "sol") continue;
      // Solana mints are case-sensitive base58.
      const mint = str(row.address) || str(row.token_address) || str(row.mint);
      if (!mint) continue;
      byMint.set(mint, costBasisFromStats(row));
    }

    const totalTokens = num(attributes.total_tokens);
    if (stats.length < perPage) break;
    if (totalTokens > 0 && byMint.size >= totalTokens) break;
  }

  return byMint;
}

/* ---------------------------------------------------------------- *
 * Portfolio
 * ---------------------------------------------------------------- */

async function mapWithConcurrency<T>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<void>,
): Promise<void> {
  let index = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (index < items.length) {
      const current = items[index];
      index += 1;
      await worker(current);
    }
  });
  await Promise.all(runners);
}

async function fetchWalletPortfolio(address: string): Promise<WalletPortfolio> {
  // A missing PnL history must not block the portfolio.
  const [balances, costBasis] = await Promise.all([
    fetchBalances(address),
    fetchWalletCostBasis(address).catch((error) => {
      console.error("[memewatch] wallet PnL lookup failed", error);
      return new Map<string, CostBasis>();
    }),
  ]);
  const { totalUsd, rows } = balances;
  const native = rows.find((row) => row.native);
  const solPriceUsd = native?.priceUsd ?? 0;

  const staticCandidates = rows
    .filter((row) => !row.native && row.usdValue > 0)
    .map((row) => ({
      ...row,
      assetType: classifyAssetStatic(row.symbol, row.name, row.coinId, row.mint, row.priceUsd),
    }))
    .filter((row) => row.assetType === "meme");

  // For listed tokens that pass static filters, check CoinGecko's categories (cached 24h)
  // so unlisted-in-our-table majors or stablecoins (e.g. new L1s, DeFi, stables) stay excluded.
  const coinIdsToCheck = Array.from(
    new Set(
      staticCandidates
        .map((row) => row.coinId)
        .filter((coinId): coinId is string => coinId !== null && coinId.length > 0),
    ),
  );
  const resolvedTypes = new Map<string, AssetType>();
  await mapWithConcurrency(coinIdsToCheck, CONCURRENCY, async (coinId) => {
    resolvedTypes.set(coinId, await resolveListedAssetType(coinId));
  });

  const memeRows = staticCandidates
    .filter((row) => !row.coinId || (resolvedTypes.get(row.coinId) ?? "meme") === "meme")
    .sort((a, b) => b.usdValue - a.usdValue);

  const monitorRows = memeRows.filter((row) => row.balance > 1);
  const dustRows = memeRows.filter((row) => row.balance <= 1);
  const selectedMonitor = monitorRows.slice(0, MAX_TOKENS);
  const selectedDust = dustRows.slice(0, MAX_TOKENS);
  const monitorIndexByMint = new Map(selectedMonitor.map((row, index) => [row.mint, index]));
  const selected = [...selectedMonitor, ...selectedDust];
  const holdings: TokenMetrics[] = [];

  await mapWithConcurrency(selected, CONCURRENCY, async (row) => {
    const monitorIndex = monitorIndexByMint.get(row.mint);
    const light = monitorIndex === undefined || monitorIndex >= FULL_DETAIL_TOKENS;
    const market = await fetchMarket(row.mint, light).catch(() => EMPTY_MARKET);
    const basis = costBasis.get(row.mint) ?? NO_COST_BASIS;
    const priceUsd = market.priceUsd || row.priceUsd;
    // Return in dollars is current price against the derived average buy.
    const unrealizedPnlUsd =
      basis.unrealizedPnlUsd !== null
        ? basis.unrealizedPnlUsd
        : basis.avgBuyPriceUsd !== null && row.balance > 0
          ? (priceUsd - basis.avgBuyPriceUsd) * row.balance
          : null;
    holdings.push({
      id: row.mint,
      symbol: row.symbol,
      name: row.name,
      assetType: "meme",
      imageUrl: market.imageUrl,
      balance: row.balance,
      priceUsd,
      usdValue: row.usdValue,
      change1hPct: market.change1hPct,
      change6hPct: market.change6hPct,
      change24hPct: market.change24hPct || row.change24hPct,
      liquidityUsd: market.liquidityUsd,
      liquidityChange1hPct: market.liquidityChange1hPct,
      avgBuyPriceUsd: basis.avgBuyPriceUsd,
      unrealizedPnlUsd,
      volume1hUsd: market.volume1hUsd,
      buys1h: market.buys1h,
      sells1h: market.sells1h,
      uniqueBuyers1h: market.uniqueBuyers1h,
      uniqueSellers1h: market.uniqueSellers1h,
      top10HolderPct: market.top10HolderPct,
      poolAddress: market.poolAddress,
      poolCount: market.poolCount,
    });
  });

  holdings.sort((a, b) => b.usdValue - a.usdValue);

  // Tokens with an unknown cost basis are left out of the PnL total.
  let memePnlTotal = 0;
  let memePnlKnown = false;
  for (const holding of holdings) {
    if (holding.unrealizedPnlUsd === null) continue;
    memePnlTotal += holding.unrealizedPnlUsd;
    memePnlKnown = true;
  }

  return {
    walletAddress: address,
    // The headline value is the whole wallet, every coin included.
    totalUsd,
    totalWalletValueUsd: totalUsd,
    totalMemeUnrealizedPnlUsd: memePnlKnown ? memePnlTotal : null,
    solPriceUsd,
    holdings,
    fetchedAtMs: Date.now(),
    tokenCount: holdings.length,
    truncated: monitorRows.length > selectedMonitor.length,
  };
}

/* ---------------------------------------------------------------- *
 * Cache: repeated refreshes must not drain API credits
 * ---------------------------------------------------------------- */

const cache = new Map<string, { expiresAt: number; value: WalletPortfolio }>();

export async function getWalletPortfolio(address: string): Promise<WalletPortfolio> {
  const now = Date.now();
  const hit = cache.get(address);
  if (hit && hit.expiresAt > now) return hit.value;

  const value = await fetchWalletPortfolio(address);
  cache.set(address, { expiresAt: now + CACHE_TTL_MS, value });

  if (cache.size > 200) {
    for (const [key, entry] of cache) {
      if (entry.expiresAt <= now) cache.delete(key);
    }
  }

  return value;
}
