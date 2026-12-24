export const ALLOWED_EMAIL_DOMAIN = "iitbhilai.ac.in";

// Email domain restriction is currently disabled so any email can sign up.
// To restrict to IIT Bhilai emails again, set VITE_RESTRICT_EMAIL_DOMAIN=true
// in frontend/.env (and RESTRICT_EMAIL_DOMAIN=true in backend/.env).
export const RESTRICT_EMAIL_DOMAIN =
  import.meta.env.VITE_RESTRICT_EMAIL_DOMAIN === "true";

export function getEmailDomainError(email) {
  if (!RESTRICT_EMAIL_DOMAIN) return null;
  if (!String(email || "").toLowerCase().endsWith(`@${ALLOWED_EMAIL_DOMAIN}`)) {
    return `Use your institute email (@${ALLOWED_EMAIL_DOMAIN})`;
  }
  return null;
}
