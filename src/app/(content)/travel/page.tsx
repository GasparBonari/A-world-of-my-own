import { profile } from "../../../content/profile";
import { trips } from "../../../content/travel";
import { TravelSection } from "../../../ui/sections/TravelSection";
import { pageMetadata } from "../../site";

export const metadata = pageMetadata({
  title: "Travel",
  description: `A world map and travel journal by ${profile.name}.`,
  path: "/travel",
});

export default function TravelPage() {
  return <TravelSection trips={trips} />;
}
