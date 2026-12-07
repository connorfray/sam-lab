// Turns results.json into Markdown tables.

import type { ProviderRun, ResultsFile, Task } from "./types.ts";

function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2;
}

const usd = (n: number | null) => (n === null ? "unknown" : n === 0 ? "$0.00" : `$${n.toFixed(4)}`);
const cell = (s: string) => s.replace(/\|/g, "\\|").replace(/\s+/g, " ").trim();

export function summarise(run: ProviderRun) {
  const t = run.tasks;
  const costs = t.map((x) => x.costUsd);
  return {
    correct: t.filter((x) => x.correct).length,
    total: t.length,
    medianSeconds: median(t.map((x) => x.seconds)),
    totalSeconds: t.reduce((a, x) => a + x.seconds, 0),
    inputTokens: t.reduce((a, x) => a + x.inputTokens, 0),
    outputTokens: t.reduce((a, x) => a + x.outputTokens, 0),
    costUsd: costs.some((c) => c === null) ? null : costs.reduce<number>((a, c) => a + (c ?? 0), 0),
    errors: t.filter((x) => x.error).length,
    supported: t.filter((x) => x.supported).length,
    unsupportedClaims: t.filter((x) => x.unsupportedClaim).length,
  };
}

export function renderMarkdown(
  results: ResultsFile,
  tasks: Task[],
  providers: { id: string; model: string }[],
): string {
  const out: string[] = [];
  out.push("### Summary", "");
  out.push("| Provider | Model | Correct | Accuracy | Median s/task | Total s | Input tokens | Output tokens | API cost |");
  out.push("|---|---|---|---|---|---|---|---|---|");
  for (const p of providers) {
    const run = results.runs[p.id];
    if (!run) {
      out.push(`| ${p.id} | ${p.model} | pending (not run yet) | | | | | | |`);
      continue;
    }
    const s = summarise(run);
    out.push(
      `| ${p.id} | ${run.model} | ${s.correct} of ${s.total} | ${((100 * s.correct) / s.total).toFixed(0)}% | ` +
        `${s.medianSeconds.toFixed(1)} | ${s.totalSeconds.toFixed(1)} | ${s.inputTokens} | ${s.outputTokens} | ${usd(s.costUsd)} |`,
    );
  }

  const ran = providers.filter((p) => results.runs[p.id]);
  out.push("", "### Per task", "");
  out.push(`| Task | CUAD label | ${ran.map((p) => `${p.id} answer | ${p.id} ok | ${p.id} s`).join(" | ")} |`);
  out.push(`|---|---|${ran.map(() => "---|---|---|").join("")}`);
  for (const task of tasks) {
    const cols = ran.map((p) => {
      const r = results.runs[p.id]!.tasks.find((x) => x.taskId === task.id);
      if (!r) return "(missing) | | ";
      const answer = r.error ? `error: ${r.error}` : (r.answer ?? "(no parseable answer)");
      return `${cell(answer).slice(0, 60)} | ${r.correct ? "yes" : "NO"} | ${r.seconds.toFixed(1)}`;
    });
    out.push(`| ${task.id} | ${task.expected ?? "(not present)"} | ${cols.join(" | ")} |`);
  }

  out.push("");
  for (const p of ran) {
    const run = results.runs[p.id]!;
    out.push(`Run details for ${p.id}: ${run.model} on ${run.hardware}, started ${run.startedAt}, settings ${JSON.stringify(run.settings)}.`, "");
  }
  return out.join("\n");
}

const QUOTE_LABEL: Record<string, string> = {
  found: "found in text",
  not_found: "NOT in text",
  missing: "no quote given",
  not_needed: "not needed",
  no_answer: "no answer",
};

/** Run 2 (answer with evidence): correct, supported and unsupported claims per provider. */
export function renderEvidenceMarkdown(
  results: ResultsFile,
  tasks: Task[],
  providers: { id: string; model: string }[],
): string {
  const out: string[] = [];
  out.push("### Summary", "");
  out.push("| Provider | Model | Correct | Supported | Unsupported claims | Median s/task | Total s | Input tokens | Output tokens | API cost |");
  out.push("|---|---|---|---|---|---|---|---|---|---|");
  for (const p of providers) {
    const run = results.runs[p.id];
    if (!run) {
      out.push(`| ${p.id} | ${p.model} | pending (not run yet) | | | | | | | |`);
      continue;
    }
    const s = summarise(run);
    out.push(
      `| ${p.id} | ${run.model} | ${s.correct} of ${s.total} | ${s.supported} of ${s.total} | ${s.unsupportedClaims} | ` +
        `${s.medianSeconds.toFixed(1)} | ${s.totalSeconds.toFixed(1)} | ${s.inputTokens} | ${s.outputTokens} | ${usd(s.costUsd)} |`,
    );
  }

  for (const p of providers.filter((x) => results.runs[x.id])) {
    const run = results.runs[p.id]!;
    out.push("", `### Per task: ${p.id}`, "");
    out.push("| Task | CUAD label | Answer | Correct | Quote | Supported | Seconds |");
    out.push("|---|---|---|---|---|---|---|");
    for (const task of tasks) {
      const r = run.tasks.find((x) => x.taskId === task.id);
      if (!r) {
        out.push(`| ${task.id} | ${task.expected ?? "(not present)"} | (missing) | | | | |`);
        continue;
      }
      const answer = r.error ? `error: ${r.error}` : (r.answer ?? "(no parseable answer)");
      out.push(
        `| ${task.id} | ${task.expected ?? "(not present)"} | ${cell(answer).slice(0, 60)} | ${r.correct ? "yes" : "NO"} | ` +
          `${QUOTE_LABEL[r.quoteStatus ?? "no_answer"]} | ${r.supported ? "yes" : "NO"} | ${r.seconds.toFixed(1)} |`,
      );
    }
    out.push("", `Run details for ${p.id}: ${run.model} on ${run.hardware}, started ${run.startedAt}, settings ${JSON.stringify(run.settings)}.`);
  }
  out.push("");
  return out.join("\n");
}
