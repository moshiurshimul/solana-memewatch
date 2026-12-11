import { NextResponse, type NextRequest } from "next/server";
import { isValidSolanaAddress } from "@/lib/portfolio";
import { getWalletPortfolio, WalletDataError } from "@/lib/coingecko";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const address = (request.nextUrl.searchParams.get("address") ?? "").trim();

  // Validate before any paid call is made.
  if (!isValidSolanaAddress(address)) {
    return NextResponse.json(
      { error: "Enter a valid Solana wallet address.", code: "bad-address" },
      { status: 400 },
    );
  }

  try {
    const portfolio = await getWalletPortfolio(address);
    return NextResponse.json(portfolio, {
      headers: { "cache-control": "no-store" },
    });
  } catch (error) {
    if (error instanceof WalletDataError) {
      if (error.code === "missing-key") {
        console.error("[memewatch] COINGECKO_API_KEY is not set in .env.local");
        return NextResponse.json(
          {
            error: "Wallet data is not available right now.",
            code: "missing-key",
          },
          { status: 503 },
        );
      }
      return NextResponse.json(
        { error: "Unable to fetch wallet data", code: "upstream" },
        { status: 502 },
      );
    }

    // Never return upstream headers or stack traces to the browser.
    console.error("[memewatch] portfolio route failed", error);
    return NextResponse.json(
      { error: "Unable to fetch wallet data", code: "upstream" },
      { status: 502 },
    );
  }
}
