/** Raise it when newsletter.title, body or yes changes in the messages: the record says which wording was agreed to. */
export const NEWSLETTER_WORDING = 1;

/** The newsletter choice, kept in the Clerk user's public metadata: next to the email, readable only by its owner. */
export interface NewsletterChoice {
  optedIn: boolean;
  /** The last "yes": when, to which wording, in which language. Kept after a withdrawal, as proof of consent. */
  consentedAt?: string;
  wording?: number;
  locale?: string;
  /** The last "no". */
  declinedAt?: string;
}

export function newsletterChoice(metadata: Record<string, unknown> | undefined): NewsletterChoice | null {
  const v = metadata?.newsletter as NewsletterChoice | undefined;
  return typeof v?.optedIn === "boolean" ? v : null;
}
