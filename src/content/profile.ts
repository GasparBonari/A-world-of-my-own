import { type Link, type Profile } from "./types";

export const github: Link = { label: "GitHub", href: "https://github.com/GasparBonari" };
export const linkedin: Link = { label: "LinkedIn", href: "https://www.linkedin.com/in/gaspar-bonari/" };

export const profile: Profile = {
  name: "Gaspar Bonari",
  role: "Senior Full Stack Developer",
  // Owner, 2026-12-18.
  pitch: "I build web applications, explore new tech and turn ideas into products.",
  location: "Remote",
  about: [
    "Hi, I am a curiosity-driven Senior Full Stack Developer.",
    "My passion for web development began in my teenage years and has continued to grow ever since.",
    "With more than six years of professional experience building scalable web applications, I’ve had the opportunity to work across a wide range of technologies and real-world projects.",
    "My strongest expertise is in React, TypeScript and Python, with experience in software architecture, real-time data visualization and end-to-end product development.",
    "I thrive on tackling new challenges and enjoy pushing myself to build thoughtful, high-quality solutions.",
    "I’m deeply committed to continuous learning, constantly refining my skills and expanding my expertise to stay current in an ever-evolving industry.",
  ],
  // Owner, 2026-12-10 (7d.5a): the stack is the expertise line below, and the portrait is the island character.
  // Owner, 2026-12-18: the current employer only; the CV carries the rest (D120).
  facts: [
    { label: "Currently", value: "OpenIIoT & Aivhy" },
    { label: "Experience", value: "6+ years" },
    { label: "Stack", value: "React · TypeScript · Python" },
    { label: "Languages", value: "English and Spanish" },
  ],
  photo: {
    src: "/content/about-portrait.png",
    alt: "Gaspar's pixel-art character from the island, smiling, in a cream shirt with a teal backpack",
    width: 48,
    height: 48,
  },
  links: [github, linkedin],
  cv: "/cv.pdf",
};
