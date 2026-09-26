import { ImageResponse } from "next/og";

export const runtime = "edge";

export const size = {
  width: 180,
  height: 180,
};
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#0d0d12", // Very dark background like the platform
          borderRadius: "36px",
        }}
      >
        <svg
          viewBox="0 0 24 24"
          width="120"
          height="120"
          style={{ overflow: "visible" }}
        >
          <defs>
            <linearGradient id="brain-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#8b5cf6" />
              <stop offset="100%" stopColor="#d946ef" />
            </linearGradient>
          </defs>
          <path
            d="M3 12 C7 6, 10 18, 14 12 S21 12 21 12"
            fill="none"
            stroke="url(#brain-gradient)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <circle cx="14" cy="12" r="2.5" fill="#fbbf24" />
        </svg>
      </div>
    ),
    {
      ...size,
    }
  );
}
