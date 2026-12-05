import Image from "next/image";
import { filled, type Life } from "../../content/types";
import { Note, SectionHeader } from "./parts";
import styles from "./sections.module.css";

export function LifeSection({ life }: { life: Life }) {
  const paragraphs = filled(life.paragraphs);

  return (
    <article className={styles.section}>
      <SectionHeader title="Life" />
      {paragraphs.length === 0 && !life.photos?.length && <Note>Photos and stories are coming soon.</Note>}
      {paragraphs.length > 0 && (
        <div className={styles.prose}>
          {paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        </div>
      )}
      {life.photos?.map((photo) => (
        <figure key={photo.src} className={styles.figure}>
          <Image src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} />
        </figure>
      ))}
    </article>
  );
}
