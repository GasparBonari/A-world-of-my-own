import { CameraControls } from "../ui/CameraControls";
import { PanelHost } from "../ui/PanelHost";
import { TouchControls } from "../ui/TouchControls";
import { WorldMount } from "../world/WorldMount";
import styles from "./HomePage.module.css";

// TODO(owner): Confirm the display name for the portfolio.
const displayName = "Gaspar";

export default function HomePage() {
  return (
    <>
      <WorldMount cameraControls={<CameraControls />} touchControls={<TouchControls showInteract={false} />} />
      <main id="main" className={styles.hero}>
        <h1>{displayName}</h1>
        <p>An explorable island and personal portfolio are in development.</p>
      </main>
      <PanelHost />
    </>
  );
}
