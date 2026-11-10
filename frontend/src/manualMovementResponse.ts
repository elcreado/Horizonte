export function releasesManualMovement(status: number): boolean {
  // A session, proxy or throttling error can occur before a retry reaches the receipt.
  // Validation and conflict responses come from the movement service itself.
  return status === 400 || status === 409;
}

export function confirmsManualMovement(status: number, result: unknown): boolean {
  if ((status !== 200 && status !== 201) || !result || typeof result !== 'object') return false;
  return 'id' in result && typeof result.id === 'number' && Number.isSafeInteger(result.id)
    && result.id > 0 && 'created' in result && result.created === (status === 201);
}
