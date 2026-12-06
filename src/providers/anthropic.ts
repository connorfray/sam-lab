// Claude through the Anthropic API, using the official SDK.
// The key is read from the ANTHROPIC_API_KEY environment variable and nowhere else.

import Anthropic from "@anthropic-ai/sdk";
import { apiCost } from "../pricing.ts";
import type { Completion, Provider } from "../types.ts";

export const CLAUDE_MODEL = process.env.CLAUDE_MODEL ?? "claude-opus-5-5";
/** Effort is set explicitly so the run does not depend on a model's default. */
export const CLAUDE_EFFORT = "medium" as const;
export const CLAUDE_MAX_TOKENS = 8_000;

let client: Anthropic | undefined;

export const anthropicProvider: Provider = {
  id: "claude",
  model: CLAUDE_MODEL,
  hardware: "Anthropic API (cloud)",
  unavailableReason: () =>
    process.env.ANTHROPIC_API_KEY ? null : "ANTHROPIC_API_KEY is not set",
  async complete(system, user): Promise<Completion> {
    client ??= new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    const response = await client.messages.create({
      model: CLAUDE_MODEL,
      max_tokens: CLAUDE_MAX_TOKENS,
      output_config: { effort: CLAUDE_EFFORT },
      system,
      messages: [{ role: "user", content: user }],
    });
    if (response.stop_reason === "refusal") {
      throw new Error(`Claude declined the request (${response.stop_details?.category ?? "no category"})`);
    }
    if (response.stop_reason === "max_tokens") throw new Error("Reply was cut off at max_tokens");
    let text = "";
    for (const block of response.content) {
      if (block.type === "text") text += block.text;
    }
    const usage = response.usage;
    return {
      text,
      inputTokens:
        usage.input_tokens + (usage.cache_creation_input_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0),
      // output_tokens includes thinking tokens, which are billed as output.
      outputTokens: usage.output_tokens,
      raw: response,
    };
  },
  cost: (inputTokens, outputTokens) => apiCost(CLAUDE_MODEL, inputTokens, outputTokens),
};
