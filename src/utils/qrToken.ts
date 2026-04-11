/** JWT has exactly 3 segments separated by dots (header.payload.sig). */
export function isLikelyJwt(token: string): boolean {
  const t = token.trim();
  if (!t || t.length < 20) return false;
  const parts = t.split('.');
  return parts.length === 3 && parts.every((p) => p.length > 0);
}
