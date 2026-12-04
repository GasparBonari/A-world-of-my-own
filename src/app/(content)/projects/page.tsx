import { profile } from "../../../content/profile";
import { projects } from "../../../content/projects";
import { ProjectsSection } from "../../../ui/sections/ProjectsSection";
import { pageMetadata } from "../../site";

export const metadata = pageMetadata({
  title: "Projects",
  description: `Projects by ${profile.name}: pixel-art worlds, 3D sites, games and web apps.`,
  path: "/projects",
});

export default function ProjectsPage() {
  return <ProjectsSection projects={projects} />;
}
