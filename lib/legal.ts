/**
 * Business details shown on the legal pages and in emails.
 * Fill these in (or set the env vars) before launch.
 */
export const LEGAL = {
  brand: "Nice List from Santa",
  /** Legal name of the seller (you or your company), as on your Stripe account. */
  businessName: process.env.NEXT_PUBLIC_LEGAL_NAME || "Evgenii Stepanishin",
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "hello@nicelistfromsanta.com",
  /** Postal address is required by some consumer laws; a registered agent address works. */
  address: process.env.NEXT_PUBLIC_LEGAL_ADDRESS || "Stihova 10, 1000 Ljubljana, Slovenia",
  governingLaw: process.env.NEXT_PUBLIC_GOVERNING_LAW || "the Republic of Slovenia",
  effectiveDate: "December 3, 2026",
} as const;
