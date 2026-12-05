import { getProject } from "./projects";

// One registry for the menu, panels (`?s=`), pages and world interactables.

export const topSectionIds = ["about", "experience", "skills", "projects", "contact", "cv", "life", "travel"] as const;

export type TopSectionId = (typeof topSectionIds)[number];
export type SectionId = TopSectionId | `projects/${string}`;
export type Section = { id: SectionId; title: string; route: string };

const titles: Record<TopSectionId, string> = {
  about: "About",
  experience: "Experience",
  skills: "Skills",
  projects: "Projects",
  contact: "Contact",
  cv: "CV",
  life: "Life",
  travel: "Travel",
};

/** Top-level sections in menu order. */
export const sections: readonly Section[] = topSectionIds.map((id) => ({
  id,
  title: titles[id],
  route: `/${id}`,
}));

export function projectSectionId(slug: string): SectionId {
  return `projects/${slug}`;
}

/**
 * Resolves an id from anywhere (a `?s=` value, an interactable target) to its
 * section. Unknown ids and unknown project slugs return undefined.
 */
export function getSection(id: string): Section | undefined {
  const top = sections.find((section) => section.id === id);
  if (top) return top;

  const slug = id.startsWith("projects/") ? id.slice("projects/".length) : undefined;
  const project = slug ? getProject(slug) : undefined;
  return project && { id: projectSectionId(project.slug), title: project.title, route: `/${id}` };
}

export function isSectionId(id: string): id is SectionId {
  return getSection(id) !== undefined;
}

/** The section a URL path belongs to: `/projects/<slug>` belongs to `projects`. */
export function sectionForPath(pathname: string): Section | undefined {
  const [first] = pathname.split("/").filter(Boolean);
  return sections.find((section) => section.id === first);
}

/** The section a page path shows: `/projects/surfbit/` → `projects/surfbit`. */
export function sectionIdForPath(pathname: string): SectionId | undefined {
  const id = pathname.split("/").filter(Boolean).join("/");
  return isSectionId(id) ? id : undefined;
}
