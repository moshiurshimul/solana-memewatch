import { ImageResponse } from "next/og";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/seo";

export const alt = `${SITE_NAME} — ${SITE_TAGLINE}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          backgroundColor: "#111824",
          backgroundImage:
            "radial-gradient(circle at 85% 18%, rgba(56, 209, 194, 0.18), transparent 45%), radial-gradient(circle at 15% 88%, rgba(56, 209, 194, 0.1), transparent 40%)",
          color: "#f3f4f6",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top brand bar */}
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <div
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "16px",
              backgroundColor: "rgba(56, 209, 194, 0.15)",
              border: "1.5px solid rgba(56, 209, 194, 0.42)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
              <path
                d="M19.07 4.93A10 10 0 0 0 6.99 3.34"
                stroke="#38d1c2"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <path
                d="M2.29 9.62a10 10 0 1 0 19.02-1.27"
                stroke="#38d1c2"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <path
                d="M16.24 7.76a6 6 0 1 0-8.01 8.91"
                stroke="#38d1c2"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <path
                d="M17.99 11.66a6 6 0 0 1-2.22 5.01"
                stroke="#38d1c2"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <circle cx="12" cy="12" r="2" stroke="#38d1c2" strokeWidth="2" />
              <path d="m13.41 10.59 5.66-5.66" stroke="#38d1c2" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: "26px", fontWeight: 700, letterSpacing: "-0.02em" }}>
              {SITE_NAME}
            </span>
            <span style={{ fontSize: "15px", color: "#38d1c2", letterSpacing: "0.14em" }}>
              POST-BUY PORTFOLIO RADAR
            </span>
          </div>
        </div>

        {/* Main headline */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "960px" }}>
          <div
            style={{
              fontSize: "54px",
              fontWeight: 700,
              lineHeight: 1.12,
              letterSpacing: "-0.03em",
              color: "#f8fafc",
            }}
          >
            {SITE_TAGLINE}
          </div>
          <div style={{ fontSize: "24px", lineHeight: 1.45, color: "#94a3b8" }}>
            Spot 1-hour liquidity drops, heavier selling, shifting holder flow, and recovering meme
            coins in plain language — no chart overload and no buy or sell advice.
          </div>
        </div>

        {/* Bottom signal pills */}
        <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
          {[
            { label: "1h Liquidity Flow", color: "#38d1c2", bg: "rgba(56, 209, 194, 0.12)" },
            { label: "Holder Flow (1h)", color: "#4ade80", bg: "rgba(74, 222, 128, 0.12)" },
            { label: "Post-Buy Risk Alerts", color: "#fb923c", bg: "rgba(251, 146, 60, 0.12)" },
            { label: "Read-Only Wallet Check", color: "#cbd5e1", bg: "rgba(148, 163, 184, 0.12)" },
          ].map((pill) => (
            <div
              key={pill.label}
              style={{
                display: "flex",
                alignItems: "center",
                padding: "10px 18px",
                borderRadius: "9999px",
                backgroundColor: pill.bg,
                border: `1px solid ${pill.color}`,
                color: pill.color,
                fontSize: "17px",
                fontWeight: 600,
              }}
            >
              {pill.label}
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
