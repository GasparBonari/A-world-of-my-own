import Link from "next/link";
import styles from "./(content)/ContentLayout.module.css";

export default function NotFound() {
  return (
    <main id="main" tabIndex={-1} className={styles.page}>
      <h1 className={styles.notFoundTitle}>Lost at sea</h1>
      <p>This page doesn’t exist. Try the menu above, or head back to the island.</p>
      <p>
        <Link href="/">Back to the island</Link>
      </p>
    </main>
  );
}
