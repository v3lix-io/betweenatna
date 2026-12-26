import { beforeEach, describe, expect, it, vi } from "vitest";
import { displayName, guessGender, toArabicName } from "@/lib/nameUtils";

const { invoke } = vi.hoisted(() => ({ invoke: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke } } }));

import { getDetectedGender, getEffectiveGender, resolvePlayerProfile, setGenderOverride, setProfile } from "@/lib/playerProfile";

beforeEach(() => {
  localStorage.clear();
  invoke.mockReset();
  invoke.mockResolvedValue({ data: null, error: new Error("AI unavailable") });
});

describe("Offline name rules", () => {
  it.each([["Mohammed", "محمد"], ["Amine", "أمين"], ["Salma", "سلمى"]])("maps %s correctly without AI", (name, arabic) => {
    expect(toArabicName(name)).toBe(arabic);
    expect(displayName(name, "ar")).toBe(arabic);
  });
  it("corrects a previously garbled cached Mohammed", () => {
    setProfile("Mohammed", { arabic: "موهامميد", gender: "unknown" });
    expect(displayName("Mohammed", "ar")).toBe("محمد");
  });
  it("keeps English names unchanged", () => expect(displayName("Mohammed", "en")).toBe("Mohammed"));
  it("preserves unknown nicknames instead of inventing Arabic spelling", () => expect(toArabicName("Shadow")).toBe("Shadow"));
  it("resolves known names with no AI request", async () => {
    expect(await resolvePlayerProfile("Mohammed")).toEqual({ arabic: "محمد", gender: "male" });
    expect(invoke).not.toHaveBeenCalled();
  });
});

describe("Gender choice rules", () => {
  it.each([["Mohammed", "male"], ["Amine", "male"], ["Salma", "female"]])("recognizes %s offline", (name, gender) => {
    expect(guessGender(name)).toBe(gender);
    expect(getDetectedGender(name)).toBe(gender);
  });
  it.each(["Shadow", "Nova", "مجهول", "Nour"])("leaves %s genuinely unknown", name => expect(guessGender(name)).toBe("unknown"));
  it("uses AI detection when the dictionary cannot recognize a name", () => {
    setProfile("CustomName", { gender: "female" });
    expect(getDetectedGender("CustomName")).toBe("female");
  });
  it("keeps an unknown player's choice editable after choosing", () => {
    setGenderOverride("Shadow", "female");
    expect(getEffectiveGender("Shadow")).toBe("female");
    expect(getDetectedGender("Shadow")).toBe("unknown");
  });
  it("keeps an unknown name unknown if AI is unavailable", async () => {
    await resolvePlayerProfile("Shadow");
    expect(getDetectedGender("Shadow")).toBe("unknown");
  });
});