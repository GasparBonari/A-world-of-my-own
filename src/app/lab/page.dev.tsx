import { Suspense } from "react";
import { CabinMarker } from "../../ui/CabinMarker";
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
        <LabMount cameraControls={<CameraControls />} touchControls={<TouchControls />} prompt={<><Prompt /><EggNote /><CabinMarker /></>} />
      </Suspense>
      <PanelHost />
    </main>
  );
}
