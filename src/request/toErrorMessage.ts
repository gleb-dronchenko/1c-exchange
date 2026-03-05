/**
 * Convert any thrown value to a string message for protocol failure responses.
 */
export function toErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === 'string') return err;

  return String(err);
}
