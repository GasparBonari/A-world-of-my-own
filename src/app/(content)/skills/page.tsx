import { profile } from "../../../content/profile";
import { skillGroups } from "../../../content/skills";
import { SkillsSection } from "../../../ui/sections/SkillsSection";
import { pageMetadata } from "../../site";

export const metadata = pageMetadata({
  title: "Skills",
  description: `Languages, frameworks and tools ${profile.name} works with.`,
  path: "/skills",
});

export default function SkillsPage() {
  return <SkillsSection groups={skillGroups} />;
}
