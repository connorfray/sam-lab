// Where each run's results go, and which sampling setting the local model uses.
//
// The headline runs use temperature 0. A second, clearly labelled set of runs
// uses the local model's own default temperature. Each set has its own
// results folder and its own README block, so running one never overwrites
// the other.

export type RunKind = "answer" | "evidence";

/** "0" is the headline setting. "default" leaves temperature to the model. */
export type TemperatureSetting = "0" | "default";

/** Reads LOCAL_TEMPERATURE. Only the two settings above are allowed. */
export function parseTemperatureSetting(value: string | undefined): TemperatureSetting {
  if (value === undefined || value === "" || value === "0") return "0";
  if (value === "default") return "default";
  throw new Error(`LOCAL_TEMPERATURE must be "0" (the headline runs) or "default" (the model's own default), not "${value}"`);
}

/** Ollama options for the local model. Seed 7 and the context window are the same in both settings. */
export function localOptions(setting: TemperatureSetting, numCtx: number): Record<string, number> {
  return setting === "default" ? { num_ctx: numCtx, seed: 7 } : { num_ctx: numCtx, temperature: 0, seed: 7 };
}

export interface RunLocation {
  /** Folder for results.json, results.md and raw/. */
  dir: string;
  /** README markers around the block the bench rewrites. */
  start: string;
  end: string;
  title: string;
  /** Providers allowed in this location. Null means every provider. */
  onlyProviders: string[] | null;
}

export function runLocation(kind: RunKind, setting: TemperatureSetting): RunLocation {
  if (setting === "0") {
    return kind === "answer"
      ? { dir: "results", start: "<!-- results:start -->", end: "<!-- results:end -->", title: "Run 1: answer only", onlyProviders: null }
      : { dir: "results/evidence", start: "<!-- evidence:start -->", end: "<!-- evidence:end -->", title: "Run 2: answer with evidence", onlyProviders: null };
  }
  // The default temperature runs are a local model comparison only. Claude has no temperature setting here.
  return kind === "answer"
    ? {
        dir: "results/default-temperature",
        start: "<!-- default-temperature-results:start -->",
        end: "<!-- default-temperature-results:end -->",
        title: "Run 1: answer only, local model at its default temperature",
        onlyProviders: ["local"],
      }
    : {
        dir: "results/default-temperature/evidence",
        start: "<!-- default-temperature-evidence:start -->",
        end: "<!-- default-temperature-evidence:end -->",
        title: "Run 2: answer with evidence, local model at its default temperature",
        onlyProviders: ["local"],
      };
}
