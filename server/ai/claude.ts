import Anthropic from "@anthropic-ai/sdk";
import { config } from "../config.js";
import { transcribePrompt } from "./prompts.he.js";

const transcriptClient = new Anthropic({ apiKey: config.transcriptKey || undefined, maxRetries: 2 });
const chatClient = new Anthropic({ apiKey: config.chatKey || undefined, maxRetries: 2 });

export type ChatTurn = Anthropic.Beta.Messages.BetaMessageParam;
export class AiError extends Error {
  constructor(public code: "refused" | "rate_limited" | "auth" | "overloaded" | "too_large" | "failed", message: string) { super(message); }
}

const jpeg = (b: Buffer): Anthropic.Beta.Messages.BetaImageBlockParam =>
  ({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: b.toString("base64") } });
export const imageBlock = jpeg;

async function run(client: Anthropic, opts: { system?: string; messages: ChatTurn[]; effort: "low" | "medium" | "high"; onText?: (soFar: string) => void; signal?: AbortSignal }) {
  try {
    const stream = client.beta.messages.stream({
      model: config.claudeModel,
      max_tokens: 32000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default", // a safety decline is retried on a fallback model inside the same call
      output_config: { effort: opts.effort },
      ...(opts.system ? { system: [{ type: "text" as const, text: opts.system, cache_control: { type: "ephemeral" as const } }] } : {}),
      messages: opts.messages,
    }, { signal: opts.signal });
    let soFar = "";
    stream.on("text", delta => { soFar += delta; opts.onText?.(soFar); });
    const msg = await stream.finalMessage();
    if (msg.stop_reason === "refusal") throw new AiError("refused", "Claude declined this request");
    const text = msg.content.map(b => (b.type === "text" ? b.text : "")).join("");
    return { text, truncated: msg.stop_reason === "max_tokens", model: msg.model, usage: msg.usage };
  } catch (e) {
    if (e instanceof AiError) throw e;
    if (e instanceof Anthropic.RateLimitError) throw new AiError("rate_limited", e.message);
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) throw new AiError("auth", e.message);
    if (e instanceof Anthropic.BadRequestError) throw new AiError(/too large|too long|exceed/i.test(e.message) ? "too_large" : "failed", e.message);
    if (e instanceof Anthropic.InternalServerError) throw new AiError("overloaded", e.message);
    throw new AiError("failed", e instanceof Error ? e.message : String(e));
  }
}

export const claude = {
  name: "claude" as const,
  model: config.claudeModel,
  transcribe(strips: Buffer[], onText?: (t: string) => void) {
    return run(transcriptClient, {
      effort: config.transcribeEffort,
      onText,
      messages: [{ role: "user", content: [...strips.map(jpeg), { type: "text", text: transcribePrompt(strips.length) }] }],
    });
  },
  chat(system: string, messages: ChatTurn[], onText?: (t: string) => void, signal?: AbortSignal) {
    return run(chatClient, { system, messages, effort: config.chatEffort, onText, signal });
  },
};
