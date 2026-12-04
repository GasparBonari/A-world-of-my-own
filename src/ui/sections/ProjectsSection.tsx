import Image from "next/image";
import Link from "next/link";
import { filled, shown, type Project } from "../../content/types";
import { SectionHeader, Tags } from "./parts";
import styles from "./sections.module.css";

export function ProjectsSection({ projects }: { projects: Project[] }) {
  return (
    <article className={styles.section}>
      <SectionHeader title="Projects">
        <p className={styles.lead}>Pixel-art worlds, 3D sites, games and web apps.</p>
      </SectionHeader>
      <ul className={styles.projectGrid}>
        {projects.map((project) => {
          const [cover] = project.images;
          return (
            <li key={project.slug} className={styles.projectCard}>
              {cover && (
                <Image
                  className={styles.cover}
                  src={cover.src}
                  alt=""
                  width={cover.width}
                  height={cover.height}
                  sizes="(max-width: 700px) 100vw, 28rem"
                />
              )}
              <div className={styles.projectBody}>
                <h2 className={styles.cardTitle}>
                  {/* The link covers the whole card, so the cover image stays decorative. */}
                  <Link href={`/projects/${project.slug}`} className={styles.cardLink}>
                    {project.title}
                  </Link>
                </h2>
                {shown(project.summary) && <p className={styles.summary}>{project.summary}</p>}
                <Tags items={filled(project.tech).slice(0, 4)} label="Tech" />
              </div>
            </li>
          );
        })}
      </ul>
    </article>
  );
}
