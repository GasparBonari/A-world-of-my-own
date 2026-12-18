import type { Metadata } from "next";
import { profile } from "../content/profile";

const DEV_URL = "http://localhost:3010";

/** The public origin, from NEXT_PUBLIC_SITE_URL. Paths and queries are dropped. */
export function resolveSiteUrl(value: string | undefined): URL {
  const url = new URL(value?.trim() || DEV_URL);
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error(`NEXT_PUBLIC_SITE_URL must be an http(s) URL, got "${value}"`);
  }
  return new URL(url.origin);
}

export const siteUrl = resolveSiteUrl(process.env.NEXT_PUBLIC_SITE_URL);
/** The site's name, shown above the title in link previews. */
export const siteName = "A World of My Own";
/** Name first, so a narrow tab and a search result still say whose site it is (owner, 2026-12-18). */
export const homeTitle = `${profile.name} · ${profile.role}`;

const islandImage = {
  url: "/content/island-share.png",
  alt: "Pixel-art island with a sandy beach, a log cabin, a river, a lighthouse and a snow-capped peak",
  width: 1200,
  height: 630,
  type: "image/png",
};

type PageMeta = { title: string; description: string; path: string; image?: { src: string; alt: string } };

/** Keeps canonical and social card metadata in sync for each page. */
export function pageMetadata({ title, description, path, image }: PageMeta): Metadata {
  const images = [image ? { url: image.src, alt: image.alt } : islandImage];
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName, locale: "en", url: path, title, description, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
