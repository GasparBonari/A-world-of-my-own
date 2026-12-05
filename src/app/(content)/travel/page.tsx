import { profile } from "../../../content/profile";
import { visitedCountries } from "../../../content/travel";
import { TravelSection } from "../../../ui/sections/TravelSection";
import { pageMetadata } from "../../site";

export const metadata = pageMetadata({
  title: "Travel",
  description: `A world map of the countries ${profile.name} has visited.`,
  path: "/travel",
});

export default function TravelPage() {
  return <TravelSection countries={visitedCountries} />;
}
