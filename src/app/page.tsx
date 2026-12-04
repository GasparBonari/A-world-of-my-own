import { profile } from "../content/profile";
import { shown } from "../content/types";
import { CameraControls } from "../ui/CameraControls";
import { Hero } from "../ui/Hero";
import { PanelHost } from "../ui/PanelHost";
import { Prompt } from "../ui/Prompt";
import { Settings } from "../ui/Settings";
import { TouchControls } from "../ui/TouchControls";
import { WorldMount } from "../world/WorldMount";

export default function HomePage() {
  const pitch = shown(profile.pitch) ?? "Walk around a pixel-art island or browse my work.";

  return (
    <>
      <Hero name={profile.name} role={profile.role} pitch={pitch}>
        <Settings />
      </Hero>
      <WorldMount
        cameraControls={<CameraControls />}
        touchControls={<TouchControls interaction="nearby" />}
        prompt={<Prompt />}
      />
      <PanelHost />
    </>
  );
}
