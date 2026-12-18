import type { SkillGroup } from "./types";

// From the CV's Technical skills (11.1b, owner review 2026-12-18). Django and
// MongoDB come from the CV's experience, "3D & games" from the project repos.
// Core skills, per the CV profile: React, TypeScript and Python (emphasised
// in 11.6).
const group = (name: string, skills: string[]): SkillGroup => ({
  name,
  skills: skills.map((skill) => ({ name: skill })),
});

export const skillGroups: SkillGroup[] = [
  group("Languages", ["TypeScript", "JavaScript", "Python", "SQL", "HTML & CSS"]),
  group("Frontend", ["React", "Next.js", "Vue.js", "React Native", "Tailwind CSS"]),
  group("Backend & data", ["Node.js", "Express", "Django", "MongoDB"]),
  group("Testing", ["Jest", "Cypress", "Playwright"]),
  group("Tooling & ops", ["Docker", "CI/CD", "Git", "Nginx"]),
  group("3D & games", ["Three.js", "React Three Fiber", "Phaser"]),
];
