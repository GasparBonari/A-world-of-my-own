import type { SkillGroup } from "./types";

// Grouping is a draft of the flat list on the previous portfolio; "3D & games"
// comes from the project repos. TODO(owner): confirm groups and add levels.
const group = (name: string, skills: string[]): SkillGroup => ({
  name,
  skills: skills.map((skill) => ({ name: skill })),
});

export const skillGroups: SkillGroup[] = [
  group("Languages", ["JavaScript", "TypeScript", "Python", "HTML & CSS"]),
  group("Frontend", ["React", "Next.js", "Vue.js", "React Native", "Tailwind CSS"]),
  group("Backend & data", ["Node.js", "Express", "MongoDB"]),
  group("Testing", ["Jest", "Cypress"]),
  group("Tooling & ops", ["Docker", "Git", "Nginx"]),
  group("3D & games", ["Three.js", "React Three Fiber", "Phaser"]),
];
