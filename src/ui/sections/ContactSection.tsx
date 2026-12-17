import { shown, type Contact } from "../../content/types";
import { socialIcon } from "../SocialLink";
import { SectionHeader } from "./parts";
import styles from "./sections.module.css";

type Tile = { href: string; label: string; detail: string };

/** A profile URL without its scheme and `www.`, e.g. `github.com/name`. */
function urlDetail(href: string) {
  const { hostname, pathname } = new URL(href);
  return hostname.replace(/^www\./, "") + pathname.replace(/\/$/, "");
}

function ContactTile({ href, label, detail, primary }: Tile & { primary?: boolean }) {
  const external = /^https?:/.test(href);
  return (
    <a href={href} className={styles.contactTile} data-primary={primary ? "" : undefined}
      target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined}>
      <span className={styles.contactIcon} aria-hidden="true">{socialIcon(href, label)}</span>
      <span className={styles.contactText}>
        <span className={styles.contactLabel}>{label}</span>
        <span className={styles.contactDetail}>{detail}</span>
      </span>
      <span className={styles.contactArrow} aria-hidden="true">{external ? "↗" : "→"}</span>
      {external && <span className="mw-sr"> (opens in a new tab)</span>}
    </a>
  );
}

export function ContactSection({ contact }: { contact: Contact }) {
  const availability = shown(contact.availability);
  const links: Tile[] = contact.links.map(({ href, label }) => ({ href, label, detail: urlDetail(href) }));
  return (
    <article className={styles.section}>
      <SectionHeader title="Contact">
        <p className={styles.lead}>{availability ?? "Get in touch by email or through the links below."}</p>
      </SectionHeader>
      <ul className={styles.contactList}>
        {contact.email && (
          <li>
            <ContactTile href={`mailto:${contact.email}`} label="Email" detail={contact.email} primary />
          </li>
        )}
        {links.map((link) => <li key={link.href}><ContactTile {...link} /></li>)}
      </ul>
    </article>
  );
}
