import type { Metadata } from "next";
import { Inter, Pixelify_Sans } from "next/font/google";
import type { ReactNode } from "react";
import { profile } from "../content/profile";
import { Menu } from "../ui/Menu";
import { siteName, siteUrl } from "./site";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--mw-font-body" });
const pixelify = Pixelify_Sans({
  subsets: ["latin"],
  variable: "--mw-font-pixel",
});

const title = `${profile.name} · ${profile.role}`;
const description = `Portfolio of ${profile.name}, ${profile.role}. Explore a pixel-art island or browse projects, experience, skills and contact details.`;

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: { default: title, template: `%s · ${siteName}` },
  description,
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName, locale: "en", url: "/", title, description },
  twitter: { card: "summary", title, description },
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
