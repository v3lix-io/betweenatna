type JsonObject = Record<string, unknown>;

// Recover only complete fields: never manufacture the end of an unfinished quote.
export function parseGameJson(raw: string, salvage = false): JsonObject {
  const start = raw.indexOf("{");
  if (start < 0) return { error: "Could not parse response" };
  const text = raw.slice(start);
  const candidates: string[] = [];
  let depth = 0, quoted = false, escaped = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === '"') quoted = false;
      continue;
    }
    if (char === '"') quoted = true;
    else if (char === "{" || char === "[") depth++;
    else if (char === "}" || char === "]") {
      depth--;
      if (depth === 0) {
        try { return JSON.parse(text.slice(0, i + 1)); } catch { break; }
      }
    } else if (char === "," && depth === 1) candidates.push(text.slice(0, i) + "}");
  }
  if (salvage) {
    // A cut after a completed scalar/array/object can be closed without inventing content.
    if (!quoted && depth === 1) candidates.push(text.trimEnd().replace(/,$/, "") + "}");
    for (const candidate of candidates.reverse()) {
      try { return JSON.parse(candidate); } catch { /* Try the preceding complete field. */ }
    }
  }
  return { error: "Could not parse response" };
}

export function normalizeFinalResponse(value: JsonObject, rounds: unknown[], lang: string): JsonObject {
  if (value.error) return value;
  const numeric = (x: unknown): number | null => {
    if (typeof x !== "number" && (typeof x !== "string" || !x.trim())) return null;
    const n = Number(x);
    return Number.isFinite(n) ? Math.min(100, Math.max(0, Math.round(n))) : null;
  };
  const scores = rounds.map(r => r && typeof r === "object" ? numeric((r as JsonObject).compatibilityScore) : null)
    .filter((x): x is number => x !== null);
  const score = numeric(value.finalScore) ?? (scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null);
  const summary = typeof value.summary === "string" && value.summary.trim() ? value.summary
    : typeof value.final_roast === "string" && value.final_roast.trim() ? value.final_roast : "";
  if (score === null || !summary) return { error: "Final analysis incomplete; please retry" };
  const result: JsonObject = { ...value, finalScore: score, summary,
    title: typeof value.title === "string" && value.title.trim() ? value.title : lang === "ar" ? "حكم الفهاماطور" : "Fhamateur's verdict",
    advice: typeof value.advice === "string" ? value.advice : "" };
  for (const key of ["awards", "red_flags_p1", "red_flags_p2", "callbacks", "highlights", "personality_badges"]) {
    if (!Array.isArray(result[key])) result[key] = [];
  }
  return result;
}
