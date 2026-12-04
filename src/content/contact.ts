import { github, linkedin } from "./profile";
import type { Contact } from "./types";

export const contact: Contact = {
  email: "gasparbonari@gmail.com",
  links: [linkedin, github],
  // TODO(owner): availability line (optional), e.g. open to freelance work
};
