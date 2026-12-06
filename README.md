# model-scorecard

A small scorecard for contract clause extraction. It runs the same 20 questions about real commercial contracts against a local model (through Ollama) and against Claude (through the Anthropic API), then reports accuracy, speed and cost side by side.

The questions are the ones a sourcing or contracts manager asks first: what is the renewal term, how much notice stops a renewal, which law governs, is liability capped, and can a party walk away without cause.

**Status: the local half has been run. The Claude half is built but has not been run yet. See [Claude results pending](#claude-results-pending).**

## Authorship

The code in this repository was written by Claude Code (Anthropic's coding agent) under the direction of Connor Fray, who set the goal, the task types, the rules for reporting and the review steps. The results are real outputs from the runs described below. Nothing in the results tables was written by hand.

## Results

The block below is rewritten by `npm run bench` each time it runs.

<!-- results:start -->

No run yet.

<!-- results:end -->

Raw model outputs for every task are in [results/raw/](results/raw/), and the full numbers are in [results/results.json](results/results.json).

## Claude results pending

The Claude provider is in [src/providers/anthropic.ts](src/providers/anthropic.ts). It has been type-checked but **never called**, because no API key was set on the machine when this was built and the spend had not been approved. No Claude numbers appear anywhere in this repository until that run happens.

To run it:

1. Set the key in the shell (the code reads `ANTHROPIC_API_KEY` from the environment and nowhere else):
   `$env:ANTHROPIC_API_KEY = "..."`
2. Run `npm run bench -- --provider claude`

That adds the Claude row and columns to the tables above and leaves the local results as they are.

Default model: `claude-opus-5-5` at `medium` effort. Set `CLAUDE_MODEL` to use another model. Prices for `claude-fable-5-2`, `claude-opus-5-5`, `claude-sonnet-5-5` and `claude-haiku-5-5` are in [src/pricing.ts](src/pricing.ts).

Estimated cost of the 20-task Claude run: see [Cost](#cost).

## Method

### Dataset

Tasks come from CUAD v1, the Contract Understanding Atticus Dataset: 510 commercial contracts from public EDGAR filings, labelled by lawyers for 41 clause types. See [Data license](#data-license).

Each task is one whole contract plus one question. The CUAD human-input answer for that contract and clause type is the ground truth. This project did not relabel anything.

### How the 20 tasks were chosen

Selection is mechanical, so nobody picked easy contracts. The script is [scripts/select-tasks.ts](scripts/select-tasks.ts).

1. Keep contracts whose full text is 2,000 to 30,000 characters. That leaves 225 of the 510. The point is that the whole contract fits in the local model's context window, so no model sees a cut-down excerpt and a "not present" answer means not present anywhere in the contract.
2. Put those contracts in a fixed shuffled order (sorted by the SHA-256 hash of the contract title).
3. Fill the slots below by taking the first unused contract in that order that fits. Each contract is used once.

| Clause type | Tasks where the label has a value or is Yes | Tasks where the label is "not present" or No |
|---|---|---|
| Renewal term | 3 | 1 |
| Notice period to terminate renewal | 3 | 1 |
| Governing law | 3 | 1 |
| Cap on liability | 2 | 2 |
| Termination for convenience | 2 | 2 |

So 13 tasks have a clause to find and 7 have a correct answer of "not present" or "No".

For the renewal, notice and governing law slots with a value, only contracts with a single plain label were eligible (for example `successive 1 year`, `90 days`, `Nevada`). Labels such as `perpetual` or `6 months; 12 months` were skipped because marking them would need judgement.

The selected records are committed in [data/tasks.json](data/tasks.json). The raw CUAD download is not committed. To rebuild the task file, download `CUAD_v1.json` and `master_clauses.csv` from the official CUAD release into `data/raw/` and run `npm run select`.

### Prompt

Every provider gets the same system prompt and the same question text, in [src/prompt.ts](src/prompt.ts). The model must reply with one JSON object: `{"answer": "...", "quote": "..."}`. Only `answer` is scored. `quote` is kept so a person can check the model's reasoning. The prompt tells the model that the contract is data and that instructions inside it must be ignored.

### Scoring rule

This rule was written and tested before any model output was looked at. The code is [src/scoring.ts](src/scoring.ts) and its tests are in [test/scoring.test.ts](test/scoring.test.ts). Each task is correct or not. There is no partial credit.

- **Parsing.** The answer is the `answer` string in the first valid JSON object in the reply. If there is none, the task is wrong.
- **Errors.** If the call fails, times out, or the prompt does not fit the context window, the task is wrong. Failed tasks are never dropped.
- **Yes/No tasks** (cap on liability, termination for convenience). Correct only if the answer is Yes or No and matches the CUAD label.
- **Not present.** When CUAD has no label for the clause, the answer is correct only if it is `NOT_PRESENT` (also accepted: "not present", "none", "n/a"). When CUAD has a label, a not-present answer is wrong.
- **Durations** (renewal term, notice period). The first number and unit in the answer must equal the label's. Years count as 12 months and weeks as 7 days, so "12 months" matches "1 year". Days and months are never converted into each other, so "3 months" does not match "90 days". The word "successive" in a label is ignored.
- **Governing law.** Names are compared after lower-casing, removing punctuation, dropping lead-ins such as "State of" or "Province of", and keeping only the part before the first comma. So "State of Nevada" matches "Nevada" and "Ontario" matches "Ontario, Canada". A wider or different place is wrong ("Canada" does not match "Ontario, Canada").

### Measurements

- **Seconds** are wall-clock time for the single API call, measured by the harness. For the local model, one untimed warm-up call is made first so model load time is not counted.
- **Tokens** are what each API reports. Output tokens include the model's reasoning tokens for both providers.
- **Cost.** For Claude, tokens times the published list price (see [Cost](#cost)). For the local model, API cost is zero. Hardware, electricity and setup time are not zero and are not measured here.

### Settings

| | Local | Claude (pending) |
|---|---|---|
| Model | `huihui_ai/gpt-oss-abliterated:20b` | `claude-opus-5-5` |
| Where | Ollama on the laptop below | Anthropic API |
| Context window | 16,384 tokens (`num_ctx`) | model default |
| Sampling | temperature 0, seed 7 | not settable on this model |
| Reasoning | model default thinking level | adaptive thinking, `medium` effort |

## Hardware

Local runs: Windows 11 laptop, NVIDIA RTX 5080 Laptop GPU with 16 GB VRAM, 32 GB RAM, Ollama 0.40.21, Node 26.

## Cost

Claude prices come from the published Anthropic pricing page, checked on 2026-12-06: https://platform.claude.com/docs/en/about-claude/pricing

| Model | Input, per million tokens | Output, per million tokens |
|---|---|---|
| `claude-opus-5-5` (default here) | $4 | $20 |
| `claude-sonnet-5-5` | $2 | $10 |
| `claude-haiku-5-5` (prompts up to 100,000 tokens) | $0.10 | $0.50 |
| `claude-fable-5-2` | $8 | $40 |

ESTIMATE_PLACEHOLDER

## Limits

Read the numbers with these in mind.

- **Small sample.** 20 tasks. One task is 5 percentage points. Differences of two or three tasks are not meaningful.
- **Single run.** Each task was run once per model. There is no measure of run-to-run variation.
- **One local model.** The local result says something about one 20B model on one laptop, not about local models in general.
- **Modified local model.** The local model is a community-modified ("abliterated") build of gpt-oss 20b from the public Ollama library, not the stock release. Its accuracy may differ from the stock model. See [Open choices](#open-choices).
- **Short contracts only.** Contracts over 30,000 characters were excluded so they fit the local context window. Long contracts are harder and are where a large context window matters most, so this sample probably flatters the local model.
- **Labels are not perfect.** CUAD labels are treated as the truth. Where a label is arguable, a model can be marked wrong for a defensible answer. No label was changed after seeing outputs.
- **Strict marking.** Some reasonable answers are marked wrong by the rule (for example "3 months" against a "90 days" label). The rule was fixed in advance and applies to every model equally.
- **Speed is not like for like.** One side is a laptop GPU, the other is a network call to a data centre.
- **Old public contracts.** The contracts are public EDGAR filings, so any model may have seen them in training.

## Open choices

- **Stock local model.** The local half used `huihui_ai/gpt-oss-abliterated:20b` because it was already installed and no new model was to be downloaded for this build. A cleaner comparison would rerun on the stock, unmodified `gpt-oss:20b`: `ollama pull gpt-oss:20b`, then `$env:LOCAL_MODEL = "gpt-oss:20b"; npm run bench -- --provider local`. That replaces the local results. Whether to do this is the owner's call.
- **Claude model.** The default is `claude-opus-5-5`. A cheaper model can be set with `CLAUDE_MODEL`.

## Assumptions made while building

- "About 20 tasks" was fixed at exactly 20, four per clause type.
- Whole short contracts were used instead of excerpts, so that "not present" is a fair question.
- Both providers use the same plain prompt and the same lenient JSON parser. Claude's structured output feature was not used, so that neither side gets help the other does not.
- The automatic model fallback that the Anthropic API offers for declined requests is switched off, so that every Claude answer comes from the named model. A declined request counts as a wrong answer.
- Temperature 0 and a fixed seed were set for the local model to make reruns as repeatable as Ollama allows.

## Run it

Needs Node 24 or later (TypeScript files run directly) and, for the local half, Ollama with the model installed.

```
npm install
npm test                              # scoring tests
npm run bench -- --provider local     # local model only
npm run bench -- --provider claude    # Claude only, needs ANTHROPIC_API_KEY
npm run bench                         # every provider that can run
```

Running one provider keeps the other provider's last results.

Providers are plain objects that implement the `Provider` interface in [src/types.ts](src/types.ts) and are listed in [src/providers/index.ts](src/providers/index.ts).

## Data license

CUAD v1 is licensed under the Creative Commons Attribution 4.0 International license (CC BY 4.0), as stated in the dataset's own README and on the official dataset page at https://www.atticusprojectai.org/cuad. The license text is at https://creativecommons.org/licenses/by/4.0/.

[data/tasks.json](data/tasks.json) contains 20 contracts and their labels copied from CUAD v1, reorganised into one record per task. The contract text and labels are unchanged.

Citation: Dan Hendrycks, Collin Burns, Anya Chen and Spencer Ball. "CUAD: An Expert-Annotated NLP Dataset for Legal Contract Review." NeurIPS 2021 Datasets and Benchmarks Track. https://arxiv.org/abs/2103.06268

The Atticus Project notes that it makes no representations about the license status of the underlying contracts, which are public filings downloadable from EDGAR.

The code in this repository is under the MIT license. See [LICENSE](LICENSE).
