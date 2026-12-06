// Local model through the Ollama HTTP API. No API cost.

import type { Completion, Provider } from "../types.ts";

const BASE_URL = process.env.OLLAMA_HOST_URL ?? "http://127.0.0.1:11434";
export const LOCAL_MODEL = process.env.LOCAL_MODEL ?? "huihui_ai/gpt-oss-abliterated:20b";
export const LOCAL_HARDWARE =
  process.env.LOCAL_HARDWARE ?? "Windows 11 laptop, NVIDIA RTX 5080 Laptop GPU (16 GB VRAM), 32 GB RAM";

/** Context window requested from Ollama. The longest task is about 30,000 characters. */
export const NUM_CTX = 16_384;
/** A task with no finished answer after this long is stopped and marked wrong. */
export const TIME_LIMIT_SECONDS = 300;
/** Temperature 0 unless LOCAL_TEMPERATURE says otherwise ("default" leaves it to the model). */
const temperature = process.env.LOCAL_TEMPERATURE ?? "0";
export const LOCAL_OPTIONS: Record<string, number> =
  temperature === "default"
    ? { num_ctx: NUM_CTX, seed: 7 }
    : { num_ctx: NUM_CTX, temperature: Number(temperature), seed: 7 };

interface ChatChunk {
  message?: { content?: string; thinking?: string };
  done?: boolean;
  done_reason?: string;
  prompt_eval_count?: number;
  eval_count?: number;
  total_duration?: number;
  load_duration?: number;
  error?: string;
}

interface ChatResult {
  content: string;
  thinking: string;
  final: ChatChunk;
}

/**
 * Calls /api/chat with streaming on. Streaming matters here: without it Node
 * gives up after 5 minutes of silence with an unhelpful "fetch failed", and a
 * model stuck in a reasoning loop looks like a network fault.
 */
async function chat(system: string, user: string): Promise<ChatResult> {
  let content = "";
  let thinking = "";
  let final: ChatChunk | undefined;
  try {
    const res = await fetch(`${BASE_URL}/api/chat`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        model: LOCAL_MODEL,
        stream: true,
        options: LOCAL_OPTIONS,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
      signal: AbortSignal.timeout(TIME_LIMIT_SECONDS * 1000),
    });
    if (!res.ok || !res.body) throw new Error(`Ollama ${res.status}: ${await res.text()}`);
    const decoder = new TextDecoder();
    let buffer = "";
    for await (const bytes of res.body) {
      buffer += decoder.decode(bytes, { stream: true });
      for (let nl = buffer.indexOf("\n"); nl !== -1; nl = buffer.indexOf("\n")) {
        const line = buffer.slice(0, nl).trim();
        buffer = buffer.slice(nl + 1);
        if (!line) continue;
        const chunk = JSON.parse(line) as ChatChunk;
        if (chunk.error) throw new Error(`Ollama: ${chunk.error}`);
        content += chunk.message?.content ?? "";
        thinking += chunk.message?.thinking ?? "";
        if (chunk.done) final = chunk;
      }
    }
  } catch (err) {
    if (err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError")) {
      throw new Error(
        `no finished answer within ${TIME_LIMIT_SECONDS} seconds ` +
          `(${thinking.length} characters of reasoning, ${content.length} of answer when stopped)`,
      );
    }
    throw err;
  }
  if (!final) throw new Error("Ollama stream ended without a final message");
  return { content, thinking, final };
}

export const ollamaProvider: Provider = {
  id: "local",
  model: LOCAL_MODEL,
  hardware: LOCAL_HARDWARE,
  unavailableReason: () => null,
  async warmUp() {
    await chat("Reply with the single word ok.", "ok");
  },
  async complete(system, user): Promise<Completion> {
    const { content, thinking, final } = await chat(system, user);
    const inputTokens = final.prompt_eval_count ?? 0;
    if (inputTokens >= NUM_CTX) throw new Error(`Prompt (${inputTokens} tokens) filled the ${NUM_CTX} token context window`);
    return {
      text: content,
      inputTokens,
      // Ollama counts the model's thinking tokens in eval_count.
      outputTokens: final.eval_count ?? 0,
      raw: { ...final, message: { role: "assistant", content, thinking } },
    };
  },
  cost: () => 0,
};
