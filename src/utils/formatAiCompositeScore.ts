/** Formats PerformanceScore.overallScore (AI composite on a 0–100 scale). */
export function formatAiCompositeScore(score: number | null | undefined): string {
  if (score == null || Number.isNaN(score)) return '—';
  const rounded = Math.round(score * 10) / 10;
  return `${rounded}/100`;
}
