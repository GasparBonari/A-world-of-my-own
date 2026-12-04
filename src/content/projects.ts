import { todo, type Image, type Project } from "./types";

// Order and links follow the previous portfolio. Descriptions come from the
// project READMEs where one exists.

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
    summary: todo("summary (old portfolio label: Retro Pixel)"),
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
    // TODO(owner): repo, if public
    live: "https://skygridops.vercel.app/",
  },
  {
    slug: "vertexa",
    title: "Vertexa Labs",
    summary: todo("summary (old portfolio label: 3D Parallax)"),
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
    summary: todo("summary (old portfolio label: 3D Solar System)"),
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
    summary: todo("summary (old portfolio label: E-commerce)"),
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
  {
    slug: "dentist",
    title: "Dentist Website",
    summary: "A portfolio website for a client, Dr. Rodrigo Cecilia, a dentist.",
    ...unknownDetails(),
    role: "Freelance (client project)",
    description: [
      "Shows the dentist’s expertise and certifications, his services, before-and-after patient showcases, and a contact section for booking appointments.",
      "The client agreed to make the site open source.",
    ],
    tech: ["HTML", "CSS", "JavaScript"],
    images: [
      screenshot(
        "dentist.png",
        "Spanish-language dental clinic homepage with a smiling woman, the headline “Tu nueva sonrisa” and three service cards.",
      ),
    ],
    repo: "https://github.com/GasparBonari/Dentist",
    live: "https://rodrigocecilia.netlify.app/",
  },
  {
    slug: "sofias-stellar",
    title: "Sofia’s Stellar",
    summary: "A 3D space survival game built with Three.js.",
    ...unknownDetails(),
    description: [
      "Sofia dreams of becoming an astronaut, and her ambition has pulled her into a dream world.",
      "The player helps her survive a cosmic adventure among stars, asteroids, the sun and a black hole, collecting resources against a time limit until she wakes up.",
    ],
    tech: ["Three.js", "JavaScript", "Vite"],
    images: [
      screenshot(
        "sofias-stellar.jpg",
        "A girl floating in space among asteroids next to a burning sun, with a score counter and an oxygen bar.",
      ),
    ],
    repo: "https://github.com/GasparBonari/Sofia-s-Stellar",
    live: "https://sofiastellargame.netlify.app/",
  },
  {
    slug: "hyades",
    title: "Hyades Bank",
    summary: "A template bank: a marketing website and a demo online-banking app.",
    ...unknownDetails(),
    description: [
      "The website is a responsive bank landing site.",
      "The app shows account balances and transaction history, transfers money between accounts and requests loans based on the current balance. Test accounts let visitors log in, and no data is saved.",
    ],
    tech: ["HTML", "CSS", "JavaScript"],
    images: [
      screenshot(
        "hyades.png",
        "Bank landing page with the headline “When banking meets honestly”, photos of a laptop, coin stacks and a plant, and a cookie banner.",
      ),
    ],
    // TODO(owner): confirm which repo to link; the website is GasparBonari/Hyades
    repo: "https://github.com/GasparBonari/Hyades-Online-Bank",
    live: "https://hyadesbank.netlify.app/",
  },
  {
    slug: "revelio",
    title: "Revelio",
    summary: todo("summary (old portfolio label: Guessing Game)"),
    ...unknownDetails(),
    description: [todo("description")],
    tech: [todo("tech used")],
    images: [
      screenshot(
        "revelio.png",
        "Pixel-style word game over a forest background with “Guess the word”, a level badge, lives, score and high score.",
      ),
    ],
    repo: "https://github.com/GasparBonari/Revelio",
    live: "https://reveliogame.netlify.app/",
  },
];

export function getProject(slug: string): Project | undefined {
  return projects.find((project) => project.slug === slug);
}
