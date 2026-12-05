import { life } from "../../../content/life";
import { profile } from "../../../content/profile";
import { LifeSection } from "../../../ui/sections/LifeSection";
import { pageMetadata } from "../../site";

export const metadata = pageMetadata({
  title: "Life",
  description: `Hobbies and life outside work with ${profile.name}.`,
  path: "/life",
});

export default function LifePage() {
  return <LifeSection life={life} />;
}
