/** Scalar rules for new exchanges. Legacy configuration codecs keep their original ordering. */
export type FieldState<T> = {state:'unset'} | {state:'value'; value:T};

export function fieldState<T>(value: T | undefined, nullable = false): FieldState<T> {
  if (value === undefined) return {state:'unset'};
  if (value === null && !nullable) throw Error('NULL_NOT_ALLOWED');
  return {state:'value', value};
}

export function safeInteger(value: unknown, min = Number.MIN_SAFE_INTEGER): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < min || Object.is(value,-0)) {
    throw Error('INTEGER_INVALID');
  }
  return value;
}

export function utcInstant(value: string): string {
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value) ||
      !Number.isFinite(Date.parse(value)) || new Date(value).toISOString() !== value) {
    throw Error('INSTANT_INVALID');
  }
  return value;
}

/** For Unicode scalar values, UTF-8 binary order equals code point order. */
export function compareStableId(left: string, right: string): number {
  const points = (s: string) => Array.from(s, char => {
    const code = char.codePointAt(0)!;
    if (code >= 0xd800 && code <= 0xdfff) throw Error('INVALID_UNICODE');
    return code;
  });
  const a = points(left), b = points(right);
  for (let i = 0; i < Math.min(a.length,b.length); i++) if (a[i] !== b[i]) return a[i] - b[i];
  return a.length - b.length;
}
