export function maintenanceActive(state: { manual_maintenance?: boolean; ai_unavailable?: boolean } | null): boolean {
  return state?.manual_maintenance === true || state?.ai_unavailable === true;
}

// 429 is temporary throttling, not evidence of exhausted credits.
export function isCreditExhausted(status: number): boolean {
  return status === 402;
}

export async function verifyPin(input: string, expected: string): Promise<boolean> {
  if (!expected) return false;
  const encode = new TextEncoder();
  const [a, b] = await Promise.all([input, expected].map(async value =>
    new Uint8Array(await crypto.subtle.digest("SHA-256", encode.encode(value)))));
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a[i] ^ b[i];
  return difference === 0;
}