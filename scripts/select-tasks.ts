// Builds data/tasks.json from the CUAD v1 files in data/raw/.
//
// Selection is mechanical so that nobody hand-picks easy contracts:
//   1. Keep contracts whose full text is 2,000 to 30,000 characters, so the
//      whole contract fits in the local model's context window with no cutting.
//   2. Order them by the SHA-256 hash of the contract title (a fixed shuffle).
//   3. Walk the quota list below in order and take the first unused contract
//      that fits each slot. Every contract is used once.
//
// Run with: npm run select

import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import type { AnswerType, Category, Task } from "../src/types.ts";

const RAW = "data/raw";
const MIN_CHARS = 2_000;
const MAX_CHARS = 30_000;

interface Spec {
  category: Category;
  answerType: AnswerType;
  /** Column names in master_clauses.csv. */
  clauseColumn: string;
  answerColumn: string;
  /** Category name used in the SQuAD-style JSON ids. */
  squadName: string;
  /** How many tasks where the label has a value (or Yes), and how many without. */
  present: number;
  absent: number;
}

const SPECS: Spec[] = [
  { category: "renewal_term", answerType: "duration", clauseColumn: "Renewal Term", answerColumn: "Renewal Term-Answer", squadName: "Renewal Term", present: 3, absent: 1 },
  { category: "notice_to_terminate_renewal", answerType: "duration", clauseColumn: "Notice Period To Terminate Renewal", answerColumn: "Notice Period To Terminate Renewal- Answer", squadName: "Notice Period To Terminate Renewal", present: 3, absent: 1 },
  { category: "governing_law", answerType: "jurisdiction", clauseColumn: "Governing Law", answerColumn: "Governing Law-Answer", squadName: "Governing Law", present: 3, absent: 1 },
  { category: "cap_on_liability", answerType: "yes_no", clauseColumn: "Cap On Liability", answerColumn: "Cap On Liability-Answer", squadName: "Cap On Liability", present: 2, absent: 2 },
  { category: "termination_for_convenience", answerType: "yes_no", clauseColumn: "Termination For Convenience", answerColumn: "Termination For Convenience-Answer", squadName: "Termination For Convenience", present: 2, absent: 2 },
];

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; } else quoted = false;
      } else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
    else if (c !== "\r") field += c;
  }
  if (field !== "" || row.length > 0) { row.push(field); rows.push(row); }
  return rows;
}

interface SquadQa { id: string; is_impossible: boolean; answers: { text: string }[] }
interface SquadDoc { title: string; paragraphs: { context: string; qas: SquadQa[] }[] }

const squad = JSON.parse(readFileSync(`${RAW}/CUAD_v1.json`, "utf8")) as { data: SquadDoc[] };
const csv = parseCsv(readFileSync(`${RAW}/master_clauses.csv`, "utf8"));
const header = csv[0]!;
const key = (s: string) => s.toLowerCase().replace(/\.pdf$/i, "").replace(/[^a-z0-9]/g, "");
const csvByTitle = new Map(csv.slice(1).map((r) => [key(r[0]!), r]));

/** A label we can score without judgement calls. */
function usableLabel(spec: Spec, label: string): boolean {
  if (spec.answerType === "duration") return /^(successive )?\d+ (day|week|month|year)s?$/i.test(label);
  if (spec.answerType === "jurisdiction") return /^[A-Za-z' ]+(, [A-Za-z ]+)?$/.test(label);
  return label === "Yes";
}

const candidates = squad.data
  .filter((d) => d.paragraphs.length === 1)
  .map((d) => ({ doc: d, text: d.paragraphs[0]!.context, row: csvByTitle.get(key(d.title)) }))
  .filter((c) => c.row !== undefined && c.text.length >= MIN_CHARS && c.text.length <= MAX_CHARS)
  .map((c) => ({ ...c, order: createHash("sha256").update(c.doc.title).digest("hex") }))
  .sort((a, b) => a.order.localeCompare(b.order));

const used = new Set<string>();
const tasks: Task[] = [];

for (const spec of SPECS) {
  const answerIdx = header.indexOf(spec.answerColumn);
  if (answerIdx === -1) throw new Error(`Missing CSV column ${spec.answerColumn}`);
  for (const wantPresent of [true, false]) {
    let need = wantPresent ? spec.present : spec.absent;
    for (const c of candidates) {
      if (need === 0) break;
      if (used.has(c.doc.title)) continue;
      const label = c.row![answerIdx]!.trim();
      const qa = c.doc.paragraphs[0]!.qas.find((q) => q.id.endsWith(`__${spec.squadName}`));
      if (!qa) continue;
      // The CSV answer and the SQuAD span must agree on whether the clause exists.
      const labelPresent = spec.answerType === "yes_no" ? label === "Yes" : label !== "";
      if (labelPresent !== !qa.is_impossible) continue;
      if (wantPresent ? !usableLabel(spec, label) : labelPresent) continue;
      used.add(c.doc.title);
      need--;
      tasks.push({
        id: "",
        category: spec.category,
        answerType: spec.answerType,
        contract: c.doc.title,
        expected: spec.answerType === "yes_no" ? (labelPresent ? "Yes" : "No") : labelPresent ? label : null,
        evidence: qa.answers.map((a) => a.text),
        text: c.text,
      });
    }
    if (need > 0) throw new Error(`Not enough contracts for ${spec.category} present=${wantPresent}`);
  }
}

tasks.forEach((t, i) => { t.id = `t${String(i + 1).padStart(2, "0")}-${t.category}`; });
writeFileSync("data/tasks.json", JSON.stringify(tasks, null, 2) + "\n");
console.log(`Candidates in size range: ${candidates.length}. Wrote ${tasks.length} tasks to data/tasks.json`);
for (const t of tasks) console.log(`${t.id}\t${t.text.length} chars\texpected=${t.expected ?? "(not present)"}\t${t.contract}`);
