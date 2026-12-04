import { contact } from "../../../content/contact";
import { profile } from "../../../content/profile";
import { ContactSection } from "../../../ui/sections/ContactSection";
import { pageMetadata } from "../../site";

export const metadata = pageMetadata({
  title: "Contact",
  description: `How to get in touch with ${profile.name}.`,
  path: "/contact",
});

export default function ContactPage() {
  return <ContactSection contact={contact} />;
}
