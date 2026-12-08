import { todo, type Image, type Project } from "./types";

// Order and links follow the previous portfolio. Descriptions come from the
// project READMEs where one exists. Summaries without a README are drafted from
// the live site and the old portfolio label. TODO(owner): check those drafts.

const screenshot = (file: string, alt: string, width = 720, height = 400): Image => ({
  src: `/content/projects/${file}`,
  alt,
  width,
  height,
});

/** Fields neither the old portfolio nor the repos say anything about. */
const unknownDetails = () => ({
  period: todo("period, e.g. 2024"),
  role: todo("role"),
  responsibilities: [todo("responsibilities")],
  challenges: [{ title: todo("challenge"), body: todo("how it was solved") }],
});

export const projects: Project[] = [
  {
    slug: "surfbit",
    title: "SURFBIT",
    summary: "A pixel-art e-commerce site for a surf and lifestyle brand: more than a store, a world to explore.",
    ...unknownDetails(),
    description: [
      "Walk around a beach town, step into Boards, Wear, Gear, Goods, the Workshop or the Beach Club, inspect products in the world and place a demo order.",
      "Orders go through a mock commerce provider with a demo catalogue and checkout.",
    ],
    tech: ["Next.js", "React", "TypeScript", "Phaser", "Zustand", "Vitest", "Vercel"],
    images: [
      screenshot(
        "surfbit.png",
        "Pixel-art town square with a SURFBIT surf shop, a Gear shop, palm trees and townspeople walking on cobblestones.",
        1848,
        964,
      ),
    ],
    repo: "https://github.com/GasparBonari/SURFBIT",
    live: "https://surfbit-surf.vercel.app/",
  },
  {
    slug: "skygrid",
    title: "SkyGrid",
    summary: "A retro pixel-style site for a drone inspection service, from site brief to report.",
    ...unknownDetails(),
    description: [todo("description")],
    tech: [todo("tech used")],
    images: [
      screenshot(
        "skygrid.png",
        "Retro browser-window layout in purple and pink with the headline “Drone inspections without shutdowns” and a pixel lightning bolt.",
        1825,
        960,
      ),
    ],
    repo: "https://github.com/GasparBonari/skygrid",
    live: "https://skygridops.vercel.app/",
  },
  {
    slug: "vertexa",
    title: "Vertexa Labs",
    summary: "A 3D parallax landing page with a glassy bubble floating over a shifting gradient.",
    ...unknownDetails(),
    description: [todo("description")],
    // From the 3D_parallax repo, if that is this project.
    tech: ["React", "TypeScript", "Three.js", "React Three Fiber", "Rapier", "Vite"],
    images: [
      screenshot(
        "vertexa.jpg",
        "Landing page with a glassy navigation bar, the headline “Near at hand, yet ever changing.” and a translucent 3D bubble over a teal gradient.",
        1833,
        961,
      ),
    ],
    // TODO(owner): confirm the repo (3D_parallax's homepage points elsewhere)
    live: "https://vertexalabs.vercel.app/",
  },
  {
    slug: "exoastroverse",
    title: "ExoAstroverse",
    summary: "An interactive 3D solar system with time and camera controls and planet info cards.",
    ...unknownDetails(),
    description: [todo("description")],
    // From the space_three repo, if that is this project.
    tech: ["React", "Three.js", "React Three Fiber", "GSAP", "Vite"],
    images: [
      screenshot(
        "exoastroverse.png",
        "3D view of Earth in space with control panels for time scale and camera presets, an Earth info card and a camera mini-map.",
      ),
    ],
    // TODO(owner): confirm the repo (space_three's homepage points elsewhere)
    live: "https://exoastroverse.vercel.app/",
  },
  {
    slug: "swiftcart",
    title: "SwiftCart",
    summary: "A colourful e-commerce storefront with product search and a shopping cart.",
    ...unknownDetails(),
    description: [todo("description")],
    tech: [todo("tech used")],
    images: [
      screenshot(
        "swiftcart.png",
        "E-commerce landing page with a colourful SwiftCart logo, a laptop surrounded by cardboard boxes, and a search bar and cart in the header.",
      ),
    ],
    repo: "https://github.com/GasparBonari/e-swiftcart",
    live: "https://e-swiftcart.netlify.app/",
  },
];

export function getProject(slug: string): Project | undefined {
  return projects.find((project) => project.slug === slug);
}
