import { linkedin, profile } from "../../../content/profile";
import { CvSection } from "../../../ui/sections/CvSection";
import { pageMetadata } from "../../site";

export const metadata = pageMetadata({
  title: "CV",
  description: `The CV of ${profile.name}, ${profile.role}.`,
  path: "/cv",
});

export default function CvPage() {
  return <CvSection cv={profile.cv} fileName={`${profile.name}.pdf`} elsewhere={linkedin} />;
}
