import { shown, type Contact } from "../../content/types";
import { SocialLink } from "../SocialLink";
import { LinkList, SectionHeader } from "./parts";
import styles from "./sections.module.css";

export function ContactSection({ contact, icons }: { contact: Contact; icons?: boolean }) {
  const availability = shown(contact.availability);
  return (
    <article className={styles.section}>
      <SectionHeader title="Contact">
        <p className={styles.lead}>{availability ?? "Get in touch by email or through the links below."}</p>
      </SectionHeader>
      {contact.email && (
        <p>
          {icons ? (
            <SocialLink href={`mailto:${contact.email}`} label={contact.email} className={styles.email} showLabel />
          ) : (
            <a href={`mailto:${contact.email}`} className={styles.email}>{contact.email}</a>
          )}
        </p>
      )}
      <LinkList links={contact.links} icons={icons} />
    </article>
  );
}
