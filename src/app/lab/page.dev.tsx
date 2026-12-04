import { Suspense } from "react";
import { CameraControls } from "../../ui/CameraControls";
import { PanelHost } from "../../ui/PanelHost";
import { Prompt } from "../../ui/Prompt";
import { TouchControls } from "../../ui/TouchControls";
import { LabMount } from "../../world/lab/LabMount";

export default function LabPage() {
  return (
    <main>
      <Suspense fallback={null}>
        <LabMount cameraControls={<CameraControls />} touchControls={<TouchControls />} prompt={<Prompt />} />
      </Suspense>
      <PanelHost />
    </main>
  );
}
