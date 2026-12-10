import Image from "next/image";
import Link from "next/link";
import { shown, type Profile } from "../../content/types";
import { LinkList, SectionHeader } from "./parts";
import styles from "./sections.module.css";

export function AboutSection({ profile, icons }: { profile: Profile; icons?: boolean }) {
  const location = shown(profile.location);
  const facts = [
    ...(location ? [{ label: "Location", value: location }] : []),
    ...(profile.facts ?? []).filter(({ value }) => shown(value)),
  ];
  return (
    <article className={styles.section}>
      <SectionHeader eyebrow="About" title={profile.role} />
      <div className={styles.aboutGrid}>
        <aside className={styles.profileCard} aria-label="At a glance">
          {profile.photo && (
            <Image className={styles.portrait} src={profile.photo.src} alt={profile.photo.alt}
              width={profile.photo.width} height={profile.photo.height} />
          )}
          <p className={styles.cardName}>{profile.name}</p>
          {!!facts.length && (
            <dl className={styles.glance}>
              {facts.map(({ label, value }) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </aside>
        <div className={styles.prose}>
          {profile.about.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </div>
      <div className={styles.aboutActions}>
        {profile.cv && (
          <a href={profile.cv} className={styles.button} download={`${profile.name}.pdf`}>Download CV</a>
        )}
        <Link href="/contact" prefetch={false} className={styles.buttonSecondary}>Get in touch</Link>
        <LinkList links={profile.links} icons={icons} />
      </div>
    </article>
  );
}
