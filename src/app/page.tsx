import type { Metadata } from "next";
import { contact } from "../content/contact";
import { profile } from "../content/profile";
import { shown } from "../content/types";
import { CabinMarker } from "../ui/CabinMarker";
import { CameraControls } from "../ui/CameraControls";
import { ControlsHint } from "../ui/ControlsHint";
import { Hero } from "../ui/Hero";
import { PanelHost } from "../ui/PanelHost";
import { Prompt } from "../ui/Prompt";
import { TouchControls } from "../ui/TouchControls";
import { WorldMount } from "../world/WorldMount";
import { pageMetadata, siteUrl } from "./site";

const title = `${profile.name} · ${profile.role}`;

export const metadata: Metadata = {
  ...pageMetadata({
    title,
    description: `Portfolio of ${profile.name}, ${profile.role}. Explore a pixel-art island or browse projects, skills and contact details.`,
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
        links={contact.email ? [...profile.links, { label: "Email", href: `mailto:${contact.email}` }] : profile.links}
        world={
          <WorldMount
            cameraControls={<CameraControls />}
            touchControls={<TouchControls interaction="nearby" />}
            prompt={<Prompt />}
          />
        }
      >
        <ControlsHint />
        <CabinMarker />
      </Hero>
      <PanelHost />
    </>
  );
}
