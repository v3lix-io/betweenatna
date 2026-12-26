import type {} from "./ai-gateway/models.d.ts";
import { GatewayError, streamChatCompletion } from "npm:@lovable.dev/ai-gateway@0.3.6";
import type { AIChatOptions } from "./aiProviders.ts";

function gatewayStatus(error: GatewayError): number {
  if (error.httpStatus) return error.httpStatus;
  if (error.code === "payment_required") return 402;
  if (error.code === "rate_limited") return 429;
  if (error.code === "request_rejected") return 400;
  if (error.code === "authentication_error") return 401;
  if (error.code === "permission_denied") return 403;
  if (error.code === "timeout") return 408;
  if (error.code === "invalid_response") return 502;
  return 503;
}

// The SDK owns Gateway authentication, transport retries and streaming. This
// adapter only rebuilds the small OpenAI-shaped JSON response the game already uses.
export async function requestLovableChat(options: AIChatOptions): Promise<Response> {
  try {
    const stream = await streamChatCompletion({
      model: "google/gemini-3-flash-preview",
      ...(options.maxTokens === undefined ? {} : { max_tokens: options.maxTokens }),
      ...(options.temperature === undefined ? {} : { temperature: options.temperature }),
      ...(options.topP === undefined ? {} : { top_p: options.topP }),
      messages: options.messages,
    });
    let content = "";
    let finishReason = "stop";
    for await (const event of stream) {
      const choice = event.choices?.[0];
      if (choice?.delta?.content) content += choice.delta.content;
      if (choice?.finish_reason) finishReason = choice.finish_reason;
    }
    return new Response(JSON.stringify({
      choices: [{ finish_reason: finishReason, index: 0, message: { role: "assistant", content } }],
    }), { status: 200, headers: { "Content-Type": "application/json" } });
  } catch (error) {
    if (error instanceof GatewayError) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: gatewayStatus(error),
        headers: { "Content-Type": "application/json" },
      });
    }
    throw error;
  }
}
