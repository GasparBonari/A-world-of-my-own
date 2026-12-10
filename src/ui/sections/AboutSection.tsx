import { shown, type Profile } from "../../content/types";
import { LinkList, SectionHeader } from "./parts";
import styles from "./sections.module.css";

export function AboutSection({ profile, icons }: { profile: Profile; icons?: boolean }) {
  const location = shown(profile.location);
  return (
    <article className={styles.section}>
      <SectionHeader eyebrow="About" title={profile.name}>
        <p className={styles.lead}>
          {profile.role}
          {location && <span className={styles.muted}> · {location}</span>}
        </p>
      </SectionHeader>
      <div className={styles.prose}>
        {profile.about.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
      <LinkList links={profile.links} icons={icons} />
    </article>
  );
}
