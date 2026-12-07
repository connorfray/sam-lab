// npm run bench                                   Run 1 (answer only), every provider that can run
// npm run bench -- --provider local               Run 1, one provider
// npm run bench -- --run evidence --provider local   Run 2 (answer with evidence), one provider
//
// Run 1 writes results/raw/<provider>/<task>.json, results/results.json and
// results/results.md. Run 2 writes the same files under results/evidence/.
// Each run refreshes its own block in README.md and leaves the other alone.
//
// With LOCAL_TEMPERATURE=default the local model runs at its own default
// temperature, and both runs write under results/default-temperature/ and to
// their own README blocks instead, so the headline results are never
// overwritten. See src/runs.ts.

import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { extractQuote, scoreEvidence } from "./evidence.ts";
import { buildUserPrompt, EVIDENCE_SYSTEM_PROMPT, SYSTEM_PROMPT } from "./prompt.ts";
import { PROVIDER_SETTINGS, PROVIDERS } from "./providers/index.ts";
import { LOCAL_TEMPERATURE } from "./providers/ollama.ts";
import { renderEvidenceMarkdown, renderMarkdown, summarise } from "./report.ts";
import { runLocation, type RunKind } from "./runs.ts";
import { extractAnswer, score } from "./scoring.ts";
import type { Provider, ProviderRun, ResultsFile, Task, TaskResult } from "./types.ts";

const README = "README.md";

const SYSTEM: Record<RunKind, string> = { answer: SYSTEM_PROMPT, evidence: EVIDENCE_SYSTEM_PROMPT };

async function runProvider(provider: Provider, tasks: Task[], kind: RunKind): Promise<ProviderRun> {
  const rawDir = `${runLocation(kind, LOCAL_TEMPERATURE).dir}/raw/${provider.id}`;
  rmSync(rawDir, { recursive: true, force: true });
  mkdirSync(rawDir, { recursive: true });

  if (provider.warmUp) {
    process.stdout.write(`[${provider.id}] warming up ${provider.model} (not timed)...\n`);
    await provider.warmUp();
  }

  const startedAt = new Date().toISOString();
  const results: TaskResult[] = [];
  for (const task of tasks) {
    const t0 = performance.now();
    let result: TaskResult;
    try {
      const completion = await provider.complete(SYSTEM[kind], buildUserPrompt(task));
      const seconds = (performance.now() - t0) / 1000;
      const answer = extractAnswer(completion.text);
      const verdict = score(task.answerType, task.expected, answer);
      result = {
        taskId: task.id, category: task.category, expected: task.expected, answer,
        correct: verdict.correct, reason: verdict.reason, seconds,
        inputTokens: completion.inputTokens, outputTokens: completion.outputTokens,
        costUsd: provider.cost(completion.inputTokens, completion.outputTokens),
      };
      if (kind === "evidence") {
        const quote = extractQuote(completion.text);
        Object.assign(result, { quote }, scoreEvidence(task.answerType, answer, quote, task.text, verdict.correct));
      }
      writeFileSync(`${rawDir}/${task.id}.json`, JSON.stringify({ taskId: task.id, model: provider.model, seconds, response: completion.raw }, null, 2) + "\n");
    } catch (err) {
      // A failed call counts as an incorrect answer. It is never dropped.
      const message = err instanceof Error ? err.message : String(err);
      result = {
        taskId: task.id, category: task.category, expected: task.expected, answer: null,
        correct: false, reason: "provider error", seconds: (performance.now() - t0) / 1000,
        inputTokens: 0, outputTokens: 0, costUsd: provider.cost(0, 0), error: message,
      };
      if (kind === "evidence") Object.assign(result, { quote: null }, scoreEvidence(task.answerType, null, null, task.text, false));
      writeFileSync(`${rawDir}/${task.id}.json`, JSON.stringify({ taskId: task.id, model: provider.model, error: message }, null, 2) + "\n");
    }
    results.push(result);
    process.stdout.write(
      `[${provider.id}] ${task.id} ${result.correct ? "correct" : "WRONG  "} ${result.seconds.toFixed(1)}s ` +
        `answer=${JSON.stringify(result.answer)} expected=${JSON.stringify(task.expected)}${result.quoteStatus ? ` quote=${result.quoteStatus}` : ""}${result.error ? ` error=${result.error}` : ""}\n`,
    );
  }
  return {
    provider: provider.id, model: provider.model, hardware: provider.hardware,
    startedAt, finishedAt: new Date().toISOString(),
    settings: PROVIDER_SETTINGS[provider.id] ?? {}, tasks: results,
  };
}

async function main(): Promise<void> {
  const { values } = parseArgs({ options: { provider: { type: "string", multiple: true }, run: { type: "string", default: "answer" } } });
  if (values.run !== "answer" && values.run !== "evidence") throw new Error(`Unknown run "${values.run}". Known: answer, evidence`);
  const kind: RunKind = values.run;
  const { dir, start: START, end: END, title, onlyProviders } = runLocation(kind, LOCAL_TEMPERATURE);
  const RESULTS_JSON = `${dir}/results.json`;
  const RESULTS_MD = `${dir}/results.md`;
  console.log(title);
  const tasks = JSON.parse(readFileSync("data/tasks.json", "utf8")) as Task[];

  // Providers that belong in this location (all of them for the headline runs).
  const providers = onlyProviders ? PROVIDERS.filter((p) => onlyProviders.includes(p.id)) : PROVIDERS;
  const wanted = values.provider;
  if (wanted) {
    for (const id of wanted) {
      if (!PROVIDERS.some((p) => p.id === id)) throw new Error(`Unknown provider "${id}". Known: ${PROVIDERS.map((p) => p.id).join(", ")}`);
      if (!providers.some((p) => p.id === id)) throw new Error(`Provider "${id}" is not part of "${title}". It runs only: ${providers.map((p) => p.id).join(", ")}`);
    }
  }
  const selected = wanted ? providers.filter((p) => wanted.includes(p.id)) : providers;

  mkdirSync(dir, { recursive: true });
  // Keep earlier runs from providers that are not being rerun now.
  const results: ResultsFile = existsSync(RESULTS_JSON)
    ? (JSON.parse(readFileSync(RESULTS_JSON, "utf8")) as ResultsFile)
    : { taskCount: tasks.length, runs: {} };
  results.taskCount = tasks.length;

  let failed = false;
  for (const provider of selected) {
    const reason = provider.unavailableReason();
    if (reason) {
      console.log(`[${provider.id}] skipped: ${reason}`);
      // Asking for a provider by name and not getting it is an error.
      if (wanted) failed = true;
      continue;
    }
    const run = await runProvider(provider, tasks, kind);
    results.runs[provider.id] = run;
    const s = summarise(run);
    console.log(
      `[${provider.id}] ${s.correct} of ${s.total} correct, ` +
        (kind === "evidence" ? `${s.supported} supported, ${s.unsupportedClaims} unsupported claims, ` : "") +
        `${s.totalSeconds.toFixed(1)}s total, ${s.errors} errors`,
    );
  }

  writeFileSync(RESULTS_JSON, JSON.stringify(results, null, 2) + "\n");
  const markdown = (kind === "evidence" ? renderEvidenceMarkdown : renderMarkdown)(results, tasks, providers);
  writeFileSync(RESULTS_MD, `# ${title}\n\nGenerated by \`npm run bench\`. Do not edit by hand.\n\n${markdown}`);
  if (existsSync(README)) {
    const readme = readFileSync(README, "utf8");
    const a = readme.indexOf(START);
    const b = readme.indexOf(END);
    if (a !== -1 && b > a) writeFileSync(README, `${readme.slice(0, a + START.length)}\n\n${markdown}\n${readme.slice(b)}`);
  }
  console.log(`Wrote ${RESULTS_JSON} and ${RESULTS_MD}`);
  if (failed) process.exitCode = 1;
}

await main();
