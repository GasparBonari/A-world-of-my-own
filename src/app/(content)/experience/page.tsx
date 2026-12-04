import { experience } from "../../../content/experience";
import { linkedin, profile } from "../../../content/profile";
import { ExperienceSection } from "../../../ui/sections/ExperienceSection";
import { pageMetadata } from "../../site";

export const metadata = pageMetadata({
  title: "Experience",
  description: `The professional experience of ${profile.name}, ${profile.role}.`,
  path: "/experience",
});

export default function ExperiencePage() {
  return <ExperienceSection experience={experience} elsewhere={linkedin} />;
}
