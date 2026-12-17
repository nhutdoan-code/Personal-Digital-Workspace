/** Simple ranked matching used by the command palette and list filters. */
export function score(query: string, text: string, fuzzy = true): number {
  const q = query.trim().toLowerCase();
  if (!q) return 1;
  const t = text.toLowerCase();
  if (t === q) return 100;
  if (t.startsWith(q)) return 80;
  const wordStart = t.split(/[\s\-·/]+/).some((w) => w.startsWith(q));
  if (wordStart) return 60;
  if (t.includes(q)) return 40;
  if (!fuzzy) return 0;
  // subsequence match
  let i = 0;
  for (const ch of t) if (ch === q[i]) i++;
  return i === q.length ? 10 : 0;
}

/** Returns [before, match, after] segments for highlighting a contiguous match. */
export function splitMatch(text: string, query: string): [string, string, string] | null {
  const q = query.trim();
  if (!q) return null;
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx < 0) return null;
  return [text.slice(0, idx), text.slice(idx, idx + q.length), text.slice(idx + q.length)];
}
