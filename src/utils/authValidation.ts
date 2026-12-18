/**
 * Client-side checks for the public auth forms (sign-up, forgot / reset
 * password). They only spare a round trip and say the problem in the user's
 * language — the backend's `@Email` / `@Size(min = 6)` are what actually
 * enforce it, so these must never be *looser* than the server.
 */

/** Same minimum as the backend's RegisterRequest and password-reset confirm. */
export const MIN_PASSWORD_LENGTH = 6;

/**
 * Deliberately shallow: something@something.tld, no spaces. Anything stricter
 * risks rejecting a real address the server would accept; the server remains
 * the judge of the rest.
 */
export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function isPasswordLongEnough(value: string): boolean {
  return value.length >= MIN_PASSWORD_LENGTH;
}
