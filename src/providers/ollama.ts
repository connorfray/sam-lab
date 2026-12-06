// Local model through the Ollama HTTP API. No API cost.

import type { Completion, Provider } from "../types.ts";

const BASE_URL = process.env.OLLAMA_HOST_URL ?? "http://127.0.0.1:11434";
export const LOCAL_MODEL = process.env.LOCAL_MODEL ?? "huihui_ai/gpt-oss-abliterated:20b";
export const LOCAL_HARDWARE =
  process.env.LOCAL_HARDWARE ?? "Windows 11 laptop, NVIDIA RTX 5080 Laptop GPU (16 GB VRAM), 32 GB RAM";

/** Context window requested from Ollama. The longest task is about 30,000 characters. */
export const NUM_CTX = 16_384;
export const LOCAL_OPTIONS = { num_ctx: NUM_CTX, temperature: 0, seed: 7 };

interface ChatResponse {
  message?: { content?: string; thinking?: string };
  prompt_eval_count?: number;
  eval_count?: number;
  total_duration?: number;
  load_duration?: number;
  error?: string;
}

async function chat(system: string, user: string): Promise<ChatResponse> {
  const res = await fetch(`${BASE_URL}/api/chat`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      model: LOCAL_MODEL,
      stream: false,
      options: LOCAL_OPTIONS,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
    signal: AbortSignal.timeout(10 * 60 * 1000),
  });
  const body = (await res.json()) as ChatResponse;
  if (!res.ok || body.error) throw new Error(`Ollama ${res.status}: ${body.error ?? "request failed"}`);
  return body;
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
    const body = await chat(system, user);
    const inputTokens = body.prompt_eval_count ?? 0;
    if (inputTokens >= NUM_CTX) throw new Error(`Prompt (${inputTokens} tokens) filled the ${NUM_CTX} token context window`);
    return {
      text: body.message?.content ?? "",
      inputTokens,
      // Ollama counts the model's thinking tokens in eval_count.
      outputTokens: body.eval_count ?? 0,
      raw: body,
    };
  },
  cost: () => 0,
};
