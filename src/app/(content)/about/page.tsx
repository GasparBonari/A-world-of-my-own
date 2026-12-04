import { profile } from "../../../content/profile";
import { AboutSection } from "../../../ui/sections/AboutSection";
import { pageMetadata } from "../../site";

export const metadata = pageMetadata({
  title: "About",
  description: `About ${profile.name}, ${profile.role}.`,
  path: "/about",
});

export default function AboutPage() {
  return <AboutSection profile={profile} />;
}
