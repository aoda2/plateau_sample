import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PLATEAU 点群ビューア – 横浜市みなとみらい",
  description:
    "Project PLATEAU の横浜市 3D 都市モデルを Mapbox + deck.gl で可視化するビューアです。",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
