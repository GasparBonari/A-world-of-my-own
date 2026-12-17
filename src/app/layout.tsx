import type { Metadata } from "next";
import { Inter, Pixelify_Sans } from "next/font/google";
import type { ReactNode } from "react";
import { profile } from "../content/profile";
import { Menu } from "../ui/Menu";
import { homeTitle, siteUrl } from "./site";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--mw-font-body" });
const pixelify = Pixelify_Sans({
  subsets: ["latin"],
  variable: "--mw-font-pixel",
});

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: { default: homeTitle, template: `%s · ${profile.name}` },
  icons: { icon: { url: "/brand/island.svg", type: "image/svg+xml" } },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${pixelify.variable}`}>
      <body>
        <a className="mw-skip" href="#main">
          Skip to content
        </a>
        <Menu name={profile.name} />
        {children}
      </body>
    </html>
  );
}
