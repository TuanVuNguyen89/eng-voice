// Compares app versions such as "1.2.0", for the server's min_app_version check.

const parts = (v) =>
  String(v)
    .split('.')
    .map((n) => parseInt(n, 10) || 0);

// True when `version` is older than `minimum`. A missing minimum never blocks.
export function isOlderThan(version, minimum) {
  if (!minimum) return false;
  const a = parts(version);
  const b = parts(minimum);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const x = a[i] || 0;
    const y = b[i] || 0;
    if (x !== y) return x < y;
  }
  return false;
}
