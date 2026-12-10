import Image from "next/image";
import type { Link } from "../content/types";

const icons = new Map(Object.entries({
  GitHub: <Image src="/assets/social/github.png" alt="" width={24} height={24} />,
  LinkedIn: <Image src="/assets/social/linkedin.png" alt="" width={24} height={24} />,
  Email: (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none"
      stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2.5" y="4.5" width="19" height="15" rx="2" />
      <path d="m3.5 6 8.5 7 8.5-7" />
    </svg>
  ),
}));

export function SocialLink({ href, label, showLabel, className }: Link & { showLabel?: boolean; className?: string }) {
  const icon = icons.get(href.startsWith("mailto:") ? "Email" : label);
  const iconOnly = Boolean(icon) && !showLabel;
  const opensNewTab = href.startsWith("https://") || href.startsWith("http://");

  return (
    <a href={href} className={className}
      target={opensNewTab ? "_blank" : undefined} rel={opensNewTab ? "noopener noreferrer" : undefined}
      aria-label={iconOnly ? label : undefined} aria-description={opensNewTab ? "Opens in a new tab" : undefined}
      title={iconOnly ? label : undefined} data-icon-only={iconOnly ? "" : undefined}>
      {icon}
      {!iconOnly && label}
    </a>
  );
}
