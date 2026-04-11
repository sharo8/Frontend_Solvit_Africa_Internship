export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PHONE_REGEX = /^[0-9+\-\s()]{7,20}$/;
export const NAME_REGEX = /^[A-Za-z\xC0-\xFF'\-\s]{2,}$/;

const UPPER = /[A-Z]/;
const LOWER = /[a-z]/;
const DIGIT = /[0-9]/;
const SPECIAL = /[!@#$%^&*()_+\-=[\]{}|;:,.?/]/;

/** Mirrors backend PasswordPolicy: 10–128 chars, upper, lower, digit, special, no whitespace. */
export function getPasswordPolicyErrors(password: string): string[] {
  const errs: string[] = [];
  if (!password || password.length < 10 || password.length > 128) {
    errs.push('Use 10–128 characters.');
  }
  if (/\s/.test(password)) {
    errs.push('No spaces allowed.');
  }
  if (password && !UPPER.test(password)) {
    errs.push('Add at least one uppercase letter.');
  }
  if (password && !LOWER.test(password)) {
    errs.push('Add at least one lowercase letter.');
  }
  if (password && !DIGIT.test(password)) {
    errs.push('Add at least one digit.');
  }
  if (password && !SPECIAL.test(password)) {
    errs.push('Add at least one special character (!@#$…).');
  }
  return errs;
}

export function validateDateRange(start?: string, end?: string) {
  if (!start || !end) return true;
  return end >= start;
}
