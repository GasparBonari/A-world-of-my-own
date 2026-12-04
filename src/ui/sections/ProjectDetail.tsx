import Image from "next/image";
import Link from "next/link";
import { filled, isTodo, shown, type Project } from "../../content/types";
import { SectionHeader, Tags } from "./parts";
import styles from "./sections.module.css";

type Props = { project: Project; previous?: Project; next?: Project };

export function ProjectDetail({ project, previous, next }: Props) {
  const summary = shown(project.summary);
  const description = filled(project.description);
  const responsibilities = filled(project.responsibilities);
  const challenges = project.challenges.filter((c) => !isTodo(c.title) && !isTodo(c.body));
  const facts = [
    { label: "Role", value: shown(project.role) },
    { label: "Period", value: shown(project.period) },
  ].filter((fact) => fact.value);
  const links = [
    project.live && { label: "Visit the live site", href: project.live },
    project.repo && { label: "Source code on GitHub", href: project.repo },
  ].filter((link) => !!link);

  return (
    <article className={styles.section}>
      <Link href="/projects" className={styles.back}>
        ← All projects
      </Link>
      <SectionHeader eyebrow="Project" title={project.title}>
        {summary && <p className={styles.lead}>{summary}</p>}
      </SectionHeader>

      {(facts.length > 0 || links.length > 0) && (
        <div className={styles.factsRow}>
          {facts.length > 0 && (
            <dl className={styles.facts}>
              {facts.map((fact) => (
                <div key={fact.label}>
                  <dt>{fact.label}</dt>
                  <dd>{fact.value}</dd>
                </div>
              ))}
            </dl>
          )}
          {links.length > 0 && (
            <ul className={styles.actions}>
              {links.map((link) => (
                <li key={link.href}>
                  <a href={link.href} className={styles.button}>
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {project.images.map((image, i) => (
        <figure key={image.src} className={styles.figure}>
          <Image
            src={image.src}
            alt={image.alt}
            width={image.width}
            height={image.height}
            sizes="(max-width: 1000px) 100vw, 60rem"
            preload={i === 0}
          />
        </figure>
      ))}

      {description.length > 0 && (
        <div className={styles.prose}>
          {description.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      )}

      {responsibilities.length > 0 && (
        <section className={styles.block} aria-labelledby="responsibilities">
          <h2 id="responsibilities" className={styles.blockTitle}>
            Responsibilities
          </h2>
          <ul className={styles.bullets}>
            {responsibilities.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      )}

      {challenges.length > 0 && (
        <section className={styles.block} aria-labelledby="challenges">
          <h2 id="challenges" className={styles.blockTitle}>
            Challenges
          </h2>
          {challenges.map((challenge) => (
            <div key={challenge.title} className={styles.challenge}>
              <h3>{challenge.title}</h3>
              <p>{challenge.body}</p>
            </div>
          ))}
        </section>
      )}

      {filled(project.tech).length > 0 && (
        <section className={styles.block} aria-labelledby="tech">
          <h2 id="tech" className={styles.blockTitle}>
            Built with
          </h2>
          <Tags items={project.tech} label="Tech" />
        </section>
      )}

      {(previous || next) && (
        <nav className={styles.pager} aria-label="More projects">
          {previous && (
            <Link href={`/projects/${previous.slug}`} rel="prev">
              ← {previous.title}
            </Link>
          )}
          {next && (
            <Link href={`/projects/${next.slug}`} rel="next" className={styles.pagerNext}>
              {next.title} →
            </Link>
          )}
        </nav>
      )}
    </article>
  );
}
