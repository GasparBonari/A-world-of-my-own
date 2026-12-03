import { Suspense } from "react";
import { TouchControls } from "../../ui/TouchControls";
import { LabMount } from "../../world/lab/LabMount";

export default function LabPage() {
  return (
    <main>
      <Suspense fallback={null}>
        <LabMount touchControls={<TouchControls />} />
      </Suspense>
    </main>
  );
}
