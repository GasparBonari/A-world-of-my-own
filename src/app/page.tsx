import type { Metadata } from "next";
import { profile } from "../content/profile";
import { shown } from "../content/types";
import { CabinMarker } from "../ui/CabinMarker";
import { CameraControls } from "../ui/CameraControls";
import { Compass } from "../ui/Compass";
import { ControlsHint } from "../ui/ControlsHint";
import { Hero } from "../ui/Hero";
import { PanelHost } from "../ui/PanelHost";
import { Prompt } from "../ui/Prompt";
import { Settings } from "../ui/Settings";
import { TouchControls } from "../ui/TouchControls";
import { WorldMount } from "../world/WorldMount";
import { pageMetadata, siteUrl } from "./site";

const title = `${profile.name} · ${profile.role}`;

export const metadata: Metadata = {
  ...pageMetadata({
    title,
    description: `Portfolio of ${profile.name}, ${profile.role}. Explore a pixel-art island or browse projects, experience, skills and contact details.`,
    path: "/",
  }),
  title: { absolute: title },
};

const person = {
  "@context": "https://schema.org",
  "@type": "Person",
  "@id": new URL("#person", siteUrl).href,
  url: siteUrl.href,
  name: profile.name,
  jobTitle: profile.role,
  sameAs: profile.links.map(({ href }) => href),
};

export default function HomePage() {
  const pitch = shown(profile.pitch) ?? "Walk around a pixel-art island or browse my work.";

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(person).replace(/</g, "\\u003c") }}
      />
      <Hero
        name={profile.name}
        role={profile.role}
        pitch={pitch}
        world={
          <WorldMount
            cameraControls={<><Compass /><CameraControls /></>}
            touchControls={<TouchControls interaction="nearby" />}
            prompt={<Prompt />}
          />
        }
      >
        <Settings />
        <ControlsHint />
        <CabinMarker />
      </Hero>
      <PanelHost />
    </>
  );
}
