// Plain typed data, shared by pages and panels. Strings are plain text,
// paragraphs are arrays and array order is display order.

export type Link = { label: string; href: string };
export type Image = { src: string; alt: string; width: number; height: number };

export type Profile = {
  name: string;
  role: string;
  pitch: string;
  location?: string;
  about: string[];
  photo?: Image;
  links: Link[];
  /** Path of the PDF in `public/`, set once the file exists. */
  cv?: string;
};

export type Project = {
  slug: string;
  title: string;
  summary: string;
  period: string;
  role: string;
  description: string[];
  responsibilities: string[];
  challenges: { title: string; body: string }[];
  tech: string[];
  images: Image[];
  repo?: string;
  live?: string;
};

/** Dates are `YYYY` or `YYYY-MM`. A missing `end` means "present". */
export type Experience = {
  company: string;
  role: string;
  start: string;
  end?: string;
  location?: string;
  summary: string;
  highlights: string[];
  tech: string[];
};

export type SkillGroup = { name: string; skills: { name: string; level?: 1 | 2 | 3 }[] };

export type Education = { institution: string; title: string; start: string; end?: string };

export type Contact = { email?: string; links: Link[]; availability?: string };

export type Life = { paragraphs: string[]; photos?: Image[] };

export type TravelEntry = {
  id: string;
  place: string;
  country: string;
  year: string;
  coordinates: { latitude: number; longitude: number };
  photo?: Image;
  note?: string;
};

const TODO_PREFIX = "TODO(owner): ";

/** Marks text the owner still has to provide. UI can detect it with `isTodo`. */
export function todo(what: string): string {
  return TODO_PREFIX + what;
}

export function isTodo(text: string): boolean {
  return text.startsWith(TODO_PREFIX);
}

/** Text to show, or undefined while it is still a placeholder. */
export function shown(text: string | undefined): string | undefined {
  return text === undefined || isTodo(text) ? undefined : text;
}

/** Drops placeholders so pages never show them to visitors. */
export function filled(texts: string[]): string[] {
  return texts.filter((text) => !isTodo(text));
}
