import { Suspense } from "react";
import { CameraControls } from "../../ui/CameraControls";
import { PanelHost } from "../../ui/PanelHost";
import { EggNote } from "../../ui/EggNote";
import { Prompt } from "../../ui/Prompt";
import { TouchControls } from "../../ui/TouchControls";
import { LabMount } from "../../world/lab/LabMount";

export default function LabPage() {
  return (
    <main>
      <Suspense fallback={null}>
        <LabMount cameraControls={<CameraControls />} touchControls={<TouchControls />} prompt={<><Prompt /><EggNote /></>} />
      </Suspense>
      <PanelHost />
    </main>
  );
}
