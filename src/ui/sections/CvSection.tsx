import { isTodo, shown, type Education, type Link } from "../../content/types";
import { formatPeriod } from "./format";
import { Note, SectionHeader } from "./parts";
import styles from "./sections.module.css";

type Props = { cv?: string; education: Education[]; elsewhere?: Link };

export function CvSection({ cv, education, elsewhere }: Props) {
  const schools = education.filter((entry) => !isTodo(entry.institution) && !isTodo(entry.start));
  return (
    <article className={styles.section}>
      <SectionHeader title="CV" />
      {cv ? (
        <p>
          <a href={cv} className={styles.button} download>
            Download CV (PDF)
          </a>
        </p>
      ) : (
        <Note>
          A downloadable CV is coming soon.
          {elsewhere && (
            <>
              {" "}
              Until then, my full profile is on <a href={elsewhere.href}>{elsewhere.label}</a>.
            </>
          )}
        </Note>
      )}
      {schools.length > 0 && (
        <section className={styles.block} aria-labelledby="education">
          <h2 id="education" className={styles.blockTitle}>
            Education
          </h2>
          <ol className={styles.timeline}>
            {schools.map((entry) => (
              <li key={`${entry.institution}-${entry.start}`} className={styles.entry}>
                <h3 className={styles.entryTitle}>{shown(entry.title) ?? entry.institution}</h3>
                <p className={styles.meta}>
                  {shown(entry.title) && `${entry.institution} · `}
                  {formatPeriod(entry.start, shown(entry.end))}
                </p>
              </li>
            ))}
          </ol>
        </section>
      )}
    </article>
  );
}
