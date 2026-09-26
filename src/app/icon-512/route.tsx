import { ImageResponse } from "next/og";

export const runtime = "nodejs";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

export async function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#0d0d12",
          borderRadius: "90px",
        }}
      >
        <svg viewBox="0 0 100 100" width="200" height="200" style={{ overflow: "visible" }}>
          <defs>
            <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#8b5cf6" />
              <stop offset="100%" stopColor="#d946ef" />
            </linearGradient>
          </defs>
          <path
            d="M14 57 C33 29, 48 86, 67 57 S100 57 100 57"
            fill="none"
            stroke="url(#g)"
            strokeWidth="10"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="67" cy="57" r="9" fill="#fbbf24" />
        </svg>
      </div>
    ),
    { ...size }
  );
}
