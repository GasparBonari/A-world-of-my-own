import type { Metadata } from "next";
import { Inter, Pixelify_Sans } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--mw-font-body" });
const pixelify = Pixelify_Sans({
  subsets: ["latin"],
  variable: "--mw-font-pixel",
});

export const metadata: Metadata = {
  title: "my_world",
  description: "A personal portfolio and explorable pixel-art island.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${pixelify.variable}`}>
      <body>{children}</body>
    </html>
  );
}
