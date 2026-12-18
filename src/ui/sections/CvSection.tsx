import type { Link } from "../../content/types";
import { pixelArt } from "../pixelArt";
import { Sprite } from "../Sprite";
import { Note, SectionHeader } from "./parts";
import styles from "./sections.module.css";

type Props = { cv?: string; fileName: string; elsewhere?: Link };

// A page with a folded corner and lines of text.
const document = pixelArt([
  "#########",
  "#ooooooo##",
  "#ooooooo#o#",
  "#ooooooo#oo#",
  "#ooooooo#####",
  "#ooooooooooo#",
  "#oo######ooo#",
  "#ooooooooooo#",
  "#oo#######oo#",
  "#ooooooooooo#",
  "#oo########o#",
  "#ooooooooooo#",
  "#oo######ooo#",
  "#ooooooooooo#",
  "#############",
]);

export function CvSection({ cv, fileName, elsewhere }: Props) {
  return (
    <article className={styles.section}>
      <SectionHeader title="CV" />
      {cv ? (
        <div className={`${styles.card} ${styles.cvCard}`}>
          <Sprite art={document} className={styles.cvIcon} />
          <p className={styles.cvFile}>{fileName}</p>
          <a href={cv} className={styles.button} download={fileName}>
            Download CV (PDF)
          </a>
        </div>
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
