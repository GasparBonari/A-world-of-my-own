import type { SkillGroup } from "../../content/types";
import { SectionHeader } from "./parts";
import styles from "./sections.module.css";

export function SkillsSection({ groups }: { groups: SkillGroup[] }) {
  return (
    <article className={styles.section}>
      <SectionHeader title="Skills" />
      <div className={styles.skillGroups}>
        {groups.map((group, i) => (
          <section key={group.name} className={styles.card} aria-labelledby={`skills-${i}`}>
            <h2 id={`skills-${i}`} className={styles.cardTitle}>
              {group.name}
            </h2>
            <ul className={styles.tags}>
              {group.skills.map((skill) => (
                <li key={skill.name}>
                  {skill.name}
                  {skill.level && (
                    <>
                      <span className={styles.level} aria-hidden="true">
                        {"●".repeat(skill.level) + "○".repeat(3 - skill.level)}
                      </span>
                      <span className="mw-sr">, level {skill.level} of 3</span>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </article>
  );
}
