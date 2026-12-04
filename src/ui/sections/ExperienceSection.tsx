import { filled, isTodo, shown, type Experience, type Link } from "../../content/types";
import { formatPeriod } from "./format";
import { Note, SectionHeader, Tags } from "./parts";
import styles from "./sections.module.css";

export function ExperienceSection({ experience, elsewhere }: { experience: Experience[]; elsewhere?: Link }) {
  const roles = experience.filter((entry) => !isTodo(entry.company) && !isTodo(entry.start));
  return (
    <article className={styles.section}>
      <SectionHeader title="Experience" />
      {roles.length === 0 && (
        <Note>
          A detailed work history is coming soon.
          {elsewhere && (
            <>
              {" "}
              Until then, you can find it on <a href={elsewhere.href}>{elsewhere.label}</a>.
            </>
          )}
        </Note>
      )}
      {roles.length > 0 && (
        <ol className={styles.timeline}>
          {roles.map((entry) => {
            const role = shown(entry.role);
            const highlights = filled(entry.highlights);
            return (
              <li key={`${entry.company}-${entry.start}`} className={styles.entry}>
                <h2 className={styles.entryTitle}>
                  {role ?? entry.company}
                  {role && <span className={styles.muted}> at {entry.company}</span>}
                </h2>
                <p className={styles.meta}>
                  {formatPeriod(entry.start, shown(entry.end))}
                  {shown(entry.location) && ` · ${entry.location}`}
                </p>
                {shown(entry.summary) && <p>{entry.summary}</p>}
                {highlights.length > 0 && (
                  <ul className={styles.bullets}>
                    {highlights.map((highlight) => (
                      <li key={highlight}>{highlight}</li>
                    ))}
                  </ul>
                )}
                <Tags items={entry.tech} label="Tech" />
              </li>
            );
          })}
        </ol>
      )}
    </article>
  );
}
