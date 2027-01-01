import { ImageResponse } from "next/og";

export const alt = "ReColhe. Sobrou? Tem quem busque.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function ImagemSocial() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: "#d22b14",
        padding: 72,
      }}
    >
      <div style={{ color: "#fff", fontSize: 44 }}>ReColhe</div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          color: "#ffcf33",
          fontSize: 136,
          lineHeight: 1,
          letterSpacing: -5,
        }}
      >
        <span>Sobrou?</span>
        <span>Tem quem busque.</span>
      </div>
      <div style={{ color: "#fff", fontSize: 34 }}>
        Doação de alimentos entre feiras, mercados, produtores e quem cozinha perto.
      </div>
    </div>,
    size,
  );
}
