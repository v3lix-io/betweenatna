export type AIProviderName = "gemini" | "lovable";
export type AIProviderMode = "auto" | AIProviderName;

export type AIProvider = {
  name: AIProviderName;
  url: string;
  model: string;
  key: string;
  extra: Record<string, string>;
};

export type AIChatMessage = { role: "system" | "user" | "assistant"; content: string };
export type AIAttempt = { provider: AIProviderName; status: number; error?: "timeout" | "network" };
export type AIChatResult = {
  response: Response;
  provider: AIProviderName | null;
  attempts: AIAttempt[];
};

type AIEnvironment = { GEMINI_API_KEY?: string };

function runtimeGeminiKey(): string | undefined {
  const runtime = globalThis as typeof globalThis & {
    Deno?: { env: { get(key: string): string | undefined } };
  };
  return runtime.Deno?.env.get("GEMINI_API_KEY");
}

export type AIChatOptions = {
  messages: AIChatMessage[];
  maxTokens?: number;
  temperature?: number;
  topP?: number;
  providers?: AIProvider[];
  fetchImpl?: typeof fetch;
  lovableImpl?: (options: AIChatOptions) => Promise<Response>;
  timeoutMs?: number;
  onCreditOutage?: () => void | Promise<void>;
};

export function configuredAIProviders(env: AIEnvironment = {
  GEMINI_API_KEY: runtimeGeminiKey(),
}): AIProvider[] {
  const providers: AIProvider[] = [];
  if (env.GEMINI_API_KEY) {
    providers.push({
      name: "gemini",
      url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
      model: "gemini-3-flash-preview",
      key: env.GEMINI_API_KEY,
      extra: { reasoning_effort: "low" },
    });
  }
  // The Gateway SDK reads its own server-side credential at call time. Always
  // keep it available as the fallback instead of manually validating its key.
  providers.push({
    name: "lovable",
    url: "https://ai.gateway.lovable.dev/v1/chat/completions",
    model: "google/gemini-3-flash-preview",
    key: "",
    extra: {},
  });
  return providers;
}

export function selectAIProviders(providers: AIProvider[], mode: AIProviderMode): AIProvider[] {
  return mode === "auto" ? providers : providers.filter(provider => provider.name === mode);
}

// Credit exhaustion, throttling and provider-side failures are safe to retry on
// the other provider. Invalid requests must not be sent twice.
export function shouldFailover(status: number): boolean {
  return status === 402 || status === 408 || status === 429 || status >= 500;
}

export function allProvidersCreditExhausted(attempts: AIAttempt[], providerCount: number): boolean {
  return providerCount > 0 && attempts.length === providerCount && attempts.every(attempt => attempt.status === 402);
}

function unavailableResponse(): Response {
  return new Response(JSON.stringify({ error: "AI providers unavailable" }), {
    status: 503,
    headers: { "Content-Type": "application/json" },
  });
}

export async function requestAIChat(options: AIChatOptions): Promise<AIChatResult> {
  const providers = options.providers ?? configuredAIProviders();
  const fetchImpl = options.fetchImpl ?? fetch;
  const attempts: AIAttempt[] = [];
  if (!providers.length) return { response: unavailableResponse(), provider: null, attempts };

  let finalResponse: Response | null = null;
  let finalProvider: AIProviderName | null = null;
  for (let index = 0; index < providers.length; index++) {
    const provider = providers[index];
    // Only the direct Gemini transport gets a deadline. Gateway streaming calls
    // must run to completion under the SDK's own transport and retry policy.
    const controller = provider.name === "gemini" ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), options.timeoutMs ?? 8_000) : null;
    try {
      const response = provider.name === "lovable"
        ? options.lovableImpl
          ? await options.lovableImpl(options)
          : unavailableResponse()
        : await fetchImpl(provider.url, {
          method: "POST",
          headers: { Authorization: `Bearer ${provider.key}`, "Content-Type": "application/json" },
          signal: controller?.signal,
          body: JSON.stringify({
            model: provider.model,
            ...provider.extra,
            ...(options.maxTokens === undefined ? {} : { max_tokens: options.maxTokens }),
            ...(options.temperature === undefined ? {} : { temperature: options.temperature }),
            ...(options.topP === undefined ? {} : { top_p: options.topP }),
            messages: options.messages,
          }),
        });
      attempts.push({ provider: provider.name, status: response.status });
      finalProvider = provider.name;
      if (response.ok) return { response, provider: provider.name, attempts };
      finalResponse = response;
      if (!shouldFailover(response.status) || index === providers.length - 1) break;
      console.warn(`AI provider ${provider.name} returned ${response.status}; trying fallback`);
      await response.text().catch(() => "");
    } catch {
      attempts.push({ provider: provider.name, status: 0, error: controller?.signal.aborted ? "timeout" : "network" });
      finalResponse = null;
      finalProvider = null;
      if (index < providers.length - 1) console.warn(`AI provider ${provider.name} failed; trying fallback`);
    } finally {
      if (timer !== null) clearTimeout(timer);
    }
  }

  if (allProvidersCreditExhausted(attempts, providers.length) && options.onCreditOutage) {
    try { await options.onCreditOutage(); } catch { console.error("Could not persist credit outage"); }
  }
  return { response: finalResponse ?? unavailableResponse(), provider: finalProvider, attempts };
}
