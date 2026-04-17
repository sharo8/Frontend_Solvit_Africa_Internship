/** Extract server error text from axios errors (ApiError, validation body, etc.). */
export function getApiErrorMessage(err: unknown, fallback: string): string {
  const ax = err as {
    response?: {
      status?: number;
      data?: { message?: string; errors?: Record<string, string> };
    };
  };
  const data = ax.response?.data;
  const msg = data?.message;
  if (typeof msg === 'string' && msg.trim()) return msg.trim();
  const errs = data?.errors;
  if (errs && typeof errs === 'object') {
    const first = Object.values(errs).find((v) => typeof v === 'string' && v.trim());
    if (first) return first;
  }
  return fallback;
}
