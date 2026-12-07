// Provider registry. To add a provider, write a file that exports a Provider
// and list it here. Each one runs on its own with: npm run bench -- --provider <id>

import type { Provider } from "../types.ts";
import { anthropicProvider, CLAUDE_EFFORT, CLAUDE_MAX_TOKENS } from "./anthropic.ts";
import { LOCAL_OPTIONS, LOCAL_TEMPERATURE, ollamaProvider, TIME_LIMIT_SECONDS } from "./ollama.ts";

export const PROVIDERS: Provider[] = [ollamaProvider, anthropicProvider];

export const PROVIDER_SETTINGS: Record<string, Record<string, unknown>> = {
  local: {
    ...LOCAL_OPTIONS,
    // Say so in the run details when temperature is left to the model, rather than leaving it out.
    ...(LOCAL_TEMPERATURE === "default" ? { temperature: "model default" } : {}),
    thinking: "model default",
    time_limit_seconds: TIME_LIMIT_SECONDS,
  },
  claude: { effort: CLAUDE_EFFORT, max_tokens: CLAUDE_MAX_TOKENS, thinking: "adaptive (always on for this model)" },
};
