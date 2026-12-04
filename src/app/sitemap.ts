import type { MetadataRoute } from "next";
import { projects } from "../content/projects";
import { sections } from "../content/sections";
import { siteUrl } from "./site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["/", ...sections.map((s) => s.route), ...projects.map((p) => `/projects/${p.slug}`)];
  return paths.map((path) => ({ url: new URL(path, siteUrl).href }));
}
