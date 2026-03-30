/**
 * Extrai JSON balanceado de um texto, ignorando { e } dentro de strings.
 * Exportado para ser testável via Vitest.
 */
export function extractBalancedJson(text: string, keyPattern: RegExp): string | null {
  // Estratégia 1: parsear o texto inteiro (se a IA retornou só o JSON)
  try {
    const stripped = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '').trim();
    const direct = JSON.parse(stripped);
    if (keyPattern.test(JSON.stringify(direct))) return stripped;
  } catch { /* continua */ }

  // Estratégia 2: encontrar o JSON pelo keyPattern com brace counting string-aware
  const idx = text.search(keyPattern);
  if (idx === -1) return null;
  let start = idx;
  while (start >= 0 && text[start] !== '{') start--;
  if (start < 0) return null;

  let depth = 0, end = -1;
  let inString = false, escaped = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (escaped) { escaped = false; continue; }
    if (ch === '\\' && inString) { escaped = true; continue; }
    if (ch === '"') { inString = !inString; continue; }
    if (inString) continue;
    if (ch === '{') depth++;
    else if (ch === '}') { depth--; if (depth === 0) { end = i; break; } }
  }
  if (end === -1) return null;
  return text.slice(start, end + 1);
}
