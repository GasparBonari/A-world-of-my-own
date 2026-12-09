import type { Link } from "../../content/types";
import { Note, SectionHeader } from "./parts";
import styles from "./sections.module.css";

type Props = { cv?: string; fileName: string; elsewhere?: Link };

export function CvSection({ cv, fileName, elsewhere }: Props) {
  return (
    <article className={styles.section}>
      <SectionHeader title="CV" />
      {cv ? (
        <p>
          <a href={cv} className={styles.button} download={fileName}>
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
    </article>
  );
}
