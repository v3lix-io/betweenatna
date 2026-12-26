import { describe, expect, it, vi } from "vitest";
import {
  allProvidersCreditExhausted,
  configuredAIProviders,
  requestAIChat,
  selectAIProviders,
  shouldFailover,
} from "../../supabase/functions/_shared/aiProviders";

const messages = [{ role: "user" as const, content: "Write one question" }];
const providers = configuredAIProviders({ GEMINI_API_KEY: "gemini-test" });
const ok = () => new Response(JSON.stringify({ choices: [{ message: { content: "{}" } }] }), { status: 200 });

describe("AI provider failover", () => {
  it("uses Gemini first and keeps Lovable as the fallback", () => {
    expect(providers.map(provider => provider.name)).toEqual(["gemini", "lovable"]);
    expect(providers[0].model).toBe("gemini-3-flash-preview");
    expect(providers[1].model).toBe("google/gemini-3-flash-preview");
  });

  it("uses Lovable directly when no Gemini key is configured", () => {
    expect(configuredAIProviders({}).map(provider => provider.name)).toEqual(["lovable"]);
  });

  it("keeps Gemini then Lovable order in automatic mode", () => {
    expect(selectAIProviders(providers, "auto").map(provider => provider.name)).toEqual(["gemini", "lovable"]);
  });

  it("uses only Gemini when Gemini is forced", () => {
    expect(selectAIProviders(providers, "gemini").map(provider => provider.name)).toEqual(["gemini"]);
  });

  it("uses only Lovable when Lovable is forced", () => {
    expect(selectAIProviders(providers, "lovable").map(provider => provider.name)).toEqual(["lovable"]);
  });

  it("does not fail over when Gemini is forced and returns an error", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(new Response("credits", { status: 402 }));
    const lovableImpl = vi.fn().mockResolvedValue(ok());
    const result = await requestAIChat({ messages, providers: selectAIProviders(providers, "gemini"), fetchImpl, lovableImpl });
    expect(result.response.status).toBe(402);
    expect(lovableImpl).not.toHaveBeenCalled();
  });

  it("does not call Lovable when Gemini succeeds", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(ok());
    const lovableImpl = vi.fn().mockResolvedValue(ok());
    const result = await requestAIChat({ messages, maxTokens: 200, providers, fetchImpl, lovableImpl });
    expect(result.provider).toBe("gemini");
    expect(lovableImpl).not.toHaveBeenCalled();
  });

  it("switches to Lovable when Gemini reports exhausted credits", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(new Response("credits", { status: 402 }));
    const lovableImpl = vi.fn().mockResolvedValue(ok());
    const onCreditOutage = vi.fn();
    const result = await requestAIChat({ messages, maxTokens: 200, providers, fetchImpl, lovableImpl, onCreditOutage });

    expect(result.response.status).toBe(200);
    expect(result.provider).toBe("lovable");
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(lovableImpl).toHaveBeenCalledTimes(1);
    expect(onCreditOutage).not.toHaveBeenCalled();
  });

  it.each([429, 503])("switches providers after a retryable %s response", async status => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(new Response("unavailable", { status }));
    const lovableImpl = vi.fn().mockResolvedValue(ok());
    const result = await requestAIChat({ messages, maxTokens: 200, providers, fetchImpl, lovableImpl });
    expect(result.provider).toBe("lovable");
    expect(result.attempts.map(attempt => attempt.status)).toEqual([status, 200]);
  });

  it("switches providers after a direct Gemini timeout", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockImplementation((_input, init) => new Promise((_resolve, reject) => {
      init?.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
    }));
    const lovableImpl = vi.fn().mockResolvedValue(ok());
    const result = await requestAIChat({ messages, maxTokens: 200, providers, fetchImpl, lovableImpl, timeoutMs: 5 });
    expect(result.provider).toBe("lovable");
    expect(result.attempts[0].error).toBe("timeout");
  });

  it("does not duplicate an invalid request on the fallback", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(new Response("bad request", { status: 400 }));
    const lovableImpl = vi.fn().mockResolvedValue(ok());
    const result = await requestAIChat({ messages, maxTokens: 200, providers, fetchImpl, lovableImpl });
    expect(result.response.status).toBe(400);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(lovableImpl).not.toHaveBeenCalled();
  });

  it("marks an outage only when every provider returns 402", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(new Response("credits", { status: 402 }));
    const lovableImpl = vi.fn().mockResolvedValue(new Response("credits", { status: 402 }));
    const onCreditOutage = vi.fn();
    const result = await requestAIChat({ messages, maxTokens: 200, providers, fetchImpl, lovableImpl, onCreditOutage });
    expect(result.response.status).toBe(402);
    expect(onCreditOutage).toHaveBeenCalledTimes(1);
  });

  it("does not mark a credit outage when the fallback is only throttled", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(new Response("credits", { status: 402 }));
    const lovableImpl = vi.fn().mockResolvedValue(new Response("throttled", { status: 429 }));
    const onCreditOutage = vi.fn();
    await requestAIChat({ messages, maxTokens: 200, providers, fetchImpl, lovableImpl, onCreditOutage });
    expect(onCreditOutage).not.toHaveBeenCalled();
  });

  it("recognizes only retryable provider failures", () => {
    expect([402, 408, 429, 500, 503].every(shouldFailover)).toBe(true);
    expect([200, 400, 401, 403, 404].some(shouldFailover)).toBe(false);
    expect(allProvidersCreditExhausted([{ provider: "gemini", status: 402 }], 2)).toBe(false);
    expect(allProvidersCreditExhausted([{ provider: "gemini", status: 402 }, { provider: "lovable", status: 402 }], 2)).toBe(true);
  });
});
