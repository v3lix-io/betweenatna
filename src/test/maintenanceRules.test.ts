import { describe, expect, it } from "vitest";
import { maintenanceActive, isCreditExhausted, verifyPin } from "../../supabase/functions/_shared/maintenanceRules";

describe("maintenance rules", () => {
  it("manual maintenance closes the game", () => expect(maintenanceActive({ manual_maintenance: true, ai_unavailable: false })).toBe(true));
  it("confirmed AI outage closes the game", () => expect(maintenanceActive({ manual_maintenance: false, ai_unavailable: true })).toBe(true));
  it("owner recovery opens when both flags are cleared", () => expect(maintenanceActive({ manual_maintenance: false, ai_unavailable: false })).toBe(false));
  it("402 is credit exhaustion", () => expect(isCreditExhausted(402)).toBe(true));
  it("429 is not credit exhaustion", () => expect(isCreditExhausted(429)).toBe(false));
  it("missing settings mean the initial game is open", () => expect(maintenanceActive(null)).toBe(false));
  it("PIN is verified against server configuration, not client claims", async () => {
    expect(await verifyPin("87654321", "87654321")).toBe(true);
    expect(await verifyPin("87654320", "87654321")).toBe(false);
    expect(await verifyPin("", "")).toBe(false);
  });
});