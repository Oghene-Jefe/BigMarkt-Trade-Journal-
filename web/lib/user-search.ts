// A PostgREST .or() filter matching people by email, username or name. Strips
// everything that is filter syntax or a wildcard (audit H-17), so typed text
// can't add filters. Null when nothing searchable is left.
export function userSearchFilter(typed: string): string | null {
  const term = typed.replace(/[%_,().*"\\]/g, "").trim();
  return term ? `email.ilike.%${term}%,username.ilike.%${term}%,display_name.ilike.%${term}%,name.ilike.%${term}%` : null;
}
