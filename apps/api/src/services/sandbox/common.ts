export const PER_CASE_TIMEOUT_MS = 1500;
export const TOTAL_TIMEOUT_MS = 30_000;
export const MAX_OUTPUT_LENGTH = 5000;

export function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== typeof b) {
    if (typeof a === 'number' && typeof b === 'number') return a === b;
    return false;
  }
  if (a === null || b === null) return a === b;
  if (typeof a !== 'object') return false;

  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b)) return false;
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!deepEqual(a[i], b[i])) return false;
    }
    return true;
  }

  const ao = a as Record<string, unknown>;
  const bo = b as Record<string, unknown>;
  const aKeys = Object.keys(ao).sort();
  const bKeys = Object.keys(bo).sort();
  if (aKeys.length !== bKeys.length) return false;
  for (let i = 0; i < aKeys.length; i++) {
    const ak = aKeys[i];
    const bk = bKeys[i];
    if (ak === undefined || bk === undefined || ak !== bk) return false;
    if (!deepEqual(ao[ak], bo[bk])) return false;
  }
  return true;
}

export function truncate(value: unknown): unknown {
  try {
    const json = JSON.stringify(value);
    if (json && json.length > MAX_OUTPUT_LENGTH) {
      return json.slice(0, MAX_OUTPUT_LENGTH) + '…';
    }
    return value;
  } catch {
    return String(value).slice(0, MAX_OUTPUT_LENGTH);
  }
}
