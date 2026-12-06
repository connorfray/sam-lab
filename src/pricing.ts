// Published Anthropic API list prices in US dollars per million tokens.
// Source: https://platform.claude.com/docs/en/about-claude/pricing
// Checked on 2026-12-06. Standard (not batch, not fast mode) rates.

export const PRICING_SOURCE = "https://platform.claude.com/docs/en/about-claude/pricing";
export const PRICING_CHECKED = "2026-12-06";

export const PRICES_PER_MILLION: Record<string, { input: number; output: number }> = {
  "claude-fable-5-2": { input: 8, output: 40 },
  "claude-opus-5-5": { input: 4, output: 20 },
  "claude-sonnet-5-5": { input: 2, output: 10 },
  // Haiku 5.5 price for prompts up to 100,000 tokens. Every task here is far below that.
  "claude-haiku-5-5": { input: 0.1, output: 0.5 },
};

export function apiCost(model: string, inputTokens: number, outputTokens: number): number | null {
  const price = PRICES_PER_MILLION[model];
  if (!price) return null;
  return (inputTokens * price.input + outputTokens * price.output) / 1_000_000;
}
