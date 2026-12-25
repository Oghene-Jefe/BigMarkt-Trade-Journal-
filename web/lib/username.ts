// Username suggestions for first-time setup. Built from the person's name,
// never from their email, so setup can't expose part of an email address.

export function randomSuffix(): string {
  return Math.random().toString(36).slice(2, 6).padEnd(4, "0");
}

/** A valid username made from a display name ("Ada Obi" becomes "ada-obi"). */
export function usernameFromName(name: string): string {
  // Someone may have typed their email in the name box at sign-up.
  if (name.includes("@")) return `trader-${randomSuffix()}`;
  const slug = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 24)
    .replace(/^-+|-+$/g, "");
  return slug.length >= 3 ? slug : `trader-${randomSuffix()}`;
}
