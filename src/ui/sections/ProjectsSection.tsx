import Image from "next/image";
import Link from "next/link";
import { shown, type Project } from "../../content/types";
import { SectionHeader } from "./parts";
import styles from "./sections.module.css";

export function ProjectsSection({ projects }: { projects: Project[] }) {
  return (
    <article className={styles.section}>
      <SectionHeader title="Projects">
        <p className={styles.lead}>Pixel-art worlds, 3D sites and web apps.</p>
      </SectionHeader>
      <ul className={styles.projectGrid}>
        {projects.map((project) => {
          const [cover] = project.images;
          return (
            <li key={project.slug} className={styles.projectCard}>
              {cover && (
                <div className={styles.coverFrame}>
                  <Image
                    className={styles.cover}
                    src={cover.src}
                    alt=""
                    width={cover.width}
                    height={cover.height}
                    sizes="(max-width: 700px) 100vw, 28rem"
                  />
                </div>
              )}
              <div className={styles.projectBody}>
                <h2 className={styles.cardTitle}>
                  {/* The link covers the whole card, so the cover image stays decorative. */}
                  <Link href={`/projects/${project.slug}`} className={styles.cardLink}>
                    {project.title}
                  </Link>
                </h2>
                {shown(project.summary) && <p className={styles.summary}>{project.summary}</p>}
              </div>
            </li>
          );
        })}
      </ul>
    </article>
  );
}
