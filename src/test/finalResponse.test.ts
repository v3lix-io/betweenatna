import { describe, expect, it } from "vitest";
import { parseGameJson, normalizeFinalResponse } from "../../supabase/functions/couples-game/finalResponse";
import { PERSONAL_PRESSURE, outputBudget } from "../../supabase/functions/couples-game/content";
import { unpackFinalResult } from "@/lib/finalResult";

describe("final analysis recovery", () => {
  it("raises only the final analysis budget to 4000", () => {
    expect(outputBudget("final_analysis")).toBe(4000);
    expect(outputBudget("generate_question")).toBe(2000);
    expect(outputBudget("analyze_answers")).toBe(2000);
  });
  it("parses complete fenced JSON without changing quotes", () => {
    expect(parseGameJson('```json\n{"finalScore":88,"summary":"قال \\"لا\\""}\n```', true))
      .toEqual({ finalScore: 88, summary: 'قال "لا"' });
  });
  it("keeps complete fields and discards a cut quote inside nested highlights", () => {
    const parsed = parseGameJson('{"finalScore":88,"summary":"حكم كامل","awards":[{"name":"جائزة"}],"highlights":[{"answer":"unfinished', true);
    expect(parsed).toEqual({ finalScore: 88, summary: "حكم كامل", awards: [{ name: "جائزة" }] });
  });
  it("does not turn provider refusal or malformed JSON into a verdict", () => {
    expect(parseGameJson("I cannot provide that", true)).toHaveProperty("error");
    expect(normalizeFinalResponse(parseGameJson('{"summary":"unfinished', true), [{ compatibilityScore: 70 }], "ar"))
      .toHaveProperty("error");
  });
  it("recovers a missing score from real round compatibility scores, never null", () => {
    expect(normalizeFinalResponse({ finalScore: null, summary: "Done" }, [{ compatibilityScore: 70 }, { compatibilityScore: 90 }], "en").finalScore).toBe(80);
  });
  it("clamps and rounds the score to a valid database integer", () => {
    for (const [input, expected] of [[150, 100], [-3, 0], [85.7, 86], [0, 0]]) {
      expect(normalizeFinalResponse({ finalScore: input, summary: "Done" }, [], "en").finalScore).toBe(expected);
    }
  });
  it("rejects invalid scores if no measured round scores are available", () => {
    expect(normalizeFinalResponse({ finalScore: "NaN", summary: "Done" }, [], "en")).toHaveProperty("error");
  });
  it("retains recovered score and fields on guest/reload reads", () => {
    const normalized = normalizeFinalResponse({ finalScore: null, summary: "حكم كامل", final_roast: "قصف", red_flags_p1: ["تفاخر"] }, [{ compatibilityScore: 80 }], "ar");
    const restored = unpackFinalResult({ final_score: normalized.finalScore, title: normalized.title, summary: normalized.summary, advice: normalized.advice, awards: [{ __meta: true, ...normalized }] });
    expect(restored.finalScore).toBe(80);
    expect(restored.summary).toBe("حكم كامل");
    expect(restored.red_flags_p1).toEqual(["تفاخر"]);
    expect(restored.final_roast).toBe("قصف");
  });
});

describe("full-match question policy", () => {
  it("requires personal pressure from round one rather than only Savage/later rounds", () => {
    expect(PERSONAL_PRESSURE).toContain("From the FIRST question to the final verdict");
    expect(PERSONAL_PRESSURE).toContain("EVERY round should have a personal stake");
  });
  it("ties romantic teasing to actual answers and excludes sexual detail with unknown ages", () => {
    expect(PERSONAL_PRESSURE).toContain("ONLY if actual answers clearly establish romantic interest");
    expect(PERSONAL_PRESSURE).toContain("Ages are unknown: keep everything non-sexual");
  });
  it("does not treat denial or opting out as proven dishonesty", () => {
    expect(PERSONAL_PRESSURE).toContain("A denial, short answer or refusal is NOT proof of a lie");
  });
});
