import { ImageResponse } from "next/og";

export const alt = "Nivaas — Expert home services at your convenience";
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
          backgroundColor: "#F6F8F7",
          color: "#17211D",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              width: 58,
              height: 58,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 8,
              backgroundColor: "#174C3C",
              color: "#FFFFFF",
              fontSize: 32,
              fontWeight: 800,
            }}
          >
            N
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 34, fontWeight: 800 }}>Nivaas</span>
            <span style={{ fontSize: 14, letterSpacing: 3, color: "#66736D" }}>
              HOME SERVICES
            </span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", maxWidth: 900 }}>
          <span style={{ fontSize: 58, lineHeight: 1.12, fontWeight: 800 }}>
            Expert Home Services. At Your Convenience.
          </span>
          <span style={{ marginTop: 24, fontSize: 25, lineHeight: 1.5, color: "#66736D" }}>
            Trusted professionals for cleaning, repairs, maintenance and everyday home needs.
          </span>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            borderTop: "1px solid #E3E8E5",
            paddingTop: 24,
            fontSize: 20,
            color: "#174C3C",
          }}
        >
          <span>Transparent pricing</span>
          <span>Verified professionals</span>
          <span>Doorstep service</span>
        </div>
      </div>
    ),
    size,
  );
}
