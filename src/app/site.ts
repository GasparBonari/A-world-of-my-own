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
export const siteName = profile.name;

type PageMeta = { title: string; description: string; path: string; image?: { src: string; alt: string } };

/** Full page metadata. Child openGraph replaces the parent's, so each page sets all of it. */
export function pageMetadata({ title, description, path, image }: PageMeta): Metadata {
  const images = image ? [{ url: image.src, alt: image.alt }] : undefined;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName, locale: "en", url: path, title, description, images },
    twitter: { card: image ? "summary_large_image" : "summary", title, description, images },
  };
}
