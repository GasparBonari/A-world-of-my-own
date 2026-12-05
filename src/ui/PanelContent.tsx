"use client";

import { contact } from "../content/contact";
import { education } from "../content/education";
import { experience } from "../content/experience";
import { life } from "../content/life";
import { linkedin, profile } from "../content/profile";
import { projects } from "../content/projects";
import type { SectionId } from "../content/sections";
import { skillGroups } from "../content/skills";
import { visitedCountries } from "../content/travel";
import { AboutSection } from "./sections/AboutSection";
import { ContactSection } from "./sections/ContactSection";
import { CvSection } from "./sections/CvSection";
import { ExperienceSection } from "./sections/ExperienceSection";
import { LifeSection } from "./sections/LifeSection";
import { ProjectDetail } from "./sections/ProjectDetail";
import { ProjectsSection } from "./sections/ProjectsSection";
import { SkillsSection } from "./sections/SkillsSection";
import { TravelSection } from "./sections/TravelSection";

/** The same section components and data as the content pages. */
export function PanelContent({ id }: { id: SectionId }) {
  switch (id) {
    case "about":
      return <AboutSection profile={profile} />;
    case "experience":
      return <ExperienceSection experience={experience} elsewhere={linkedin} />;
    case "skills":
      return <SkillsSection groups={skillGroups} />;
    case "projects":
      return <ProjectsSection projects={projects} />;
    case "contact":
      return <ContactSection contact={contact} />;
    case "cv":
      return <CvSection cv={profile.cv} education={education} elsewhere={linkedin} />;
    case "life":
      return <LifeSection life={life} />;
    case "travel":
      return <TravelSection countries={visitedCountries} />;
    default: {
      const index = projects.findIndex((project) => `projects/${project.slug}` === id);
      return <ProjectDetail project={projects[index]} previous={projects[index - 1]} next={projects[index + 1]} />;
    }
  }
}
