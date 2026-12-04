import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { profile } from "../../../../content/profile";
import { getProject, projects } from "../../../../content/projects";
import { shown } from "../../../../content/types";
import { ProjectDetail } from "../../../../ui/sections/ProjectDetail";
import { pageMetadata } from "../../../site";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return projects.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = getProject((await params).slug);
  if (!project) return {};
  const [image] = project.images;
  return pageMetadata({
    title: project.title,
    description: shown(project.summary) ?? `${project.title}, a project by ${profile.name}.`,
    path: `/projects/${project.slug}`,
    image,
  });
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const index = projects.findIndex((project) => project.slug === slug);
  if (index === -1) notFound();
  return <ProjectDetail project={projects[index]} previous={projects[index - 1]} next={projects[index + 1]} />;
}
