import { Suspense } from "react";
import { LabMount } from "../../world/lab/LabMount";

export default function LabPage() {
  return (
    <main>
      <Suspense fallback={null}>
        <LabMount />
      </Suspense>
    </main>
  );
}
