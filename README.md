# SAM Lab: local versus cloud contract extraction

A small scorecard for contract clause extraction. It runs the same 20 questions about real commercial contracts against a local model (through Ollama) and against Claude (through the Anthropic API), then reports accuracy, speed and cost side by side.

The questions are the ones a sourcing or contracts manager asks first: what is the renewal term, how much notice stops a renewal, which law governs, is liability capped, and can a party walk away without cause.

It has two runs. Run 1 scores the answer only. Run 2 also makes the model back each answer with a word for word quote from the contract, and the harness checks that the quote is really there.

**Status: both runs have been run once on the stock local model `gpt-oss:20b` and once on Claude (`claude-opus-5-5`), on 2026-12-07. The local model was also run once more at its default temperature as a separate, labelled comparison.**

## What the results show

One run of each kind per model, 20 tasks, short contracts only. Read this with the [limits](#limits) in mind: one task is 5 percentage points, and a difference of two or three tasks is not meaningful, let alone one.

- **Local, `gpt-oss:20b` on the laptop:** Run 1 18 of 20 correct. Run 2 18 of 20 correct, 18 supported, 0 unsupported claims, median 3.3 seconds per task.
- **Claude, `claude-opus-5-5`:** Run 1 17 of 20 correct. Run 2 18 of 20 correct, 18 supported, 0 unsupported claims, median 1.4 seconds per task, $0.96 for both runs.

These figures repeat the tables below, which the bench writes and which are the record.

- **In Run 2 the two models gave the same answer on all 20 tasks.** Both were marked wrong on the same two, t13 and t19. On the 13 tasks where the contract has the clause, both got 12. On the 7 tasks where it does not, both got 6.
- **Every claim of a clause came with a quote that was found word for word in the contract**, for both models. Neither had an unsupported claim.
- **The local model gave an answer on every task in all four of its runs.** The looping in its reasoning that cost the earlier local model two tasks in each of its runs did not happen once.
- **In Run 1 the two models differ on one task.** Claude said the renewal term on t01 was not present. The local model found it. In Run 2 Claude found it too.
- **Both shared misses are on yes or no questions where the CUAD label can be argued.** See [the two shared misses](#the-two-shared-misses). No label was changed.

The first local results, from a community-modified build of the same model, suggested a pattern: the local model finds clauses that exist but reports clauses that do not. **That pattern does not hold for the stock model on this sample.** It did hold for the modified build: in its Run 1 it reported a clause on four of the seven tasks that have none (a 120 day notice period, Florida law, a liability cap and a right to terminate) and gave no answer on two more. The stock model's one wrong answer on a no-clause task (t19) is shared with Claude, with the same quote. See [Earlier local model](#earlier-local-model).

What this does not show: that this local model is as good as Claude at contract review in general. It shows that on 20 short contracts and five common questions, one run each, the two gave nearly the same answers. Long contracts, other clause types and repeated runs are untested. A plan for repeated runs and other local models is in [docs/model-shortlist-plan.md](docs/model-shortlist-plan.md).

## Where this fits

SAM Lab is the lab note for a small family of software asset management tools that share one idea: keep commercial contract work on your own machine where you can. The family is SAM Runway (a local renewals dashboard), SAM Daybook, SAM Ask (an MCP server), a seat calculator and this scorecard. Each lives in its own repository. SAM Runway has a contract review step in which every finding must cite a quote, and the quote is checked against the document text. This scorecard asks the question that step depends on: can a local model be trusted to do it? Run 2 below tests exactly that.

## Authorship

The code in this repository was written by Claude Code (Anthropic's coding agent) under the direction of Connor Fray, who set the goal, the task types, the rules for reporting and the review steps. The results are real outputs from the runs described below. Nothing in the results tables was written by hand.

## Run 1: answer only

Only the answer is scored, under the [scoring rule](#scoring-rule). The block below is rewritten by `npm run bench` each time it runs.

<!-- results:start -->

### Summary

| Provider | Model | Correct | Accuracy | Median s/task | Total s | Input tokens | Output tokens | API cost |
|---|---|---|---|---|---|---|---|---|
| local | gpt-oss:20b | 18 of 20 | 90% | 2.8 | 109.7 | 65532 | 9453 | $0.00 |
| claude | claude-opus-5-5 | 17 of 20 | 85% | 1.4 | 34.3 | 105217 | 2498 | $0.4708 |

### Per task

| Task | CUAD label | local answer | local ok | local s | claude answer | claude ok | claude s |
|---|---|---|---|---|---|---|---|
| t01-renewal_term | successive 1 year | 1 year | yes | 5.3 | NOT_PRESENT | NO | 3.8 |
| t02-renewal_term | successive 1 year | 1 year | yes | 2.9 | 1 year | yes | 1.9 |
| t03-renewal_term | successive 10 years | 10 years | yes | 4.1 | 10 years | yes | 1.7 |
| t04-renewal_term | (not present) | NOT_PRESENT | yes | 1.7 | NOT_PRESENT | yes | 1.3 |
| t05-notice_to_terminate_renewal | 90 days | 90 days | yes | 2.2 | 90 days | yes | 1.0 |
| t06-notice_to_terminate_renewal | 90 days | 90 days | yes | 2.7 | 90 days | yes | 1.1 |
| t07-notice_to_terminate_renewal | 90 days | 90 days | yes | 2.1 | 90 days | yes | 1.1 |
| t08-notice_to_terminate_renewal | (not present) | NOT_PRESENT | yes | 4.1 | NOT_PRESENT | yes | 1.3 |
| t09-governing_law | Nevada | Nevada | yes | 2.3 | Nevada | yes | 1.3 |
| t10-governing_law | Maryland | Maryland | yes | 2.1 | Maryland | yes | 1.2 |
| t11-governing_law | Ontario, Canada | Ontario | yes | 6.0 | Ontario | yes | 0.9 |
| t12-governing_law | (not present) | NOT_PRESENT | yes | 2.3 | NOT_PRESENT | yes | 1.9 |
| t13-cap_on_liability | Yes | No | NO | 47.7 | No | NO | 1.8 |
| t14-cap_on_liability | Yes | Yes | yes | 6.1 | Yes | yes | 2.0 |
| t15-cap_on_liability | No | No | yes | 1.2 | No | yes | 1.5 |
| t16-cap_on_liability | No | No | yes | 1.4 | No | yes | 1.3 |
| t17-termination_for_convenience | Yes | Yes | yes | 2.9 | Yes | yes | 3.5 |
| t18-termination_for_convenience | Yes | Yes | yes | 4.7 | Yes | yes | 1.5 |
| t19-termination_for_convenience | No | Yes | NO | 6.5 | Yes | NO | 3.0 |
| t20-termination_for_convenience | No | No | yes | 1.5 | No | yes | 1.1 |

Run details for local: gpt-oss:20b on Windows 11 laptop, NVIDIA RTX 5080 Laptop GPU (16 GB VRAM), 32 GB RAM, started 2026-12-07T15:30:10.923Z, settings {"num_ctx":16384,"temperature":0,"seed":7,"thinking":"model default","time_limit_seconds":300}.

Run details for claude: claude-opus-5-5 on Anthropic API (cloud), started 2026-12-07T15:01:58.881Z, settings {"effort":"medium","max_tokens":8000,"thinking":"adaptive (always on for this model)"}.

<!-- results:end -->

Raw model outputs for every task are in [results/raw/](results/raw/), and the full numbers are in [results/results.json](results/results.json).

## Run 2: answer with evidence

Run 2 asks the same 20 questions about the same 20 contracts with the same settings. The one change is that the model must back its answer with evidence, and the harness checks the evidence mechanically. Run 1 is not touched by Run 2: its results, its rule and its files stay as they are.

### Run 2 rule

This rule was written, tested and committed before Run 2 was run on any model. The code is [src/evidence.ts](src/evidence.ts) and its tests are in [test/evidence.test.ts](test/evidence.test.ts).

- **Prompt.** The question text is the same as in Run 1. The system prompt differs only in the lines about the quote. The model must give one passage copied word for word from the contract that supports its answer. If the contract has no clause that answers the question, it must say so outright: answer `NOT_PRESENT` (or "No" for a yes or no question) and put `NO_CLAUSE` in the quote field. Both prompts are in [src/prompt.ts](src/prompt.ts).
- **Correct.** Decided on the answer alone by the Run 1 [scoring rule](#scoring-rule), unchanged.
- **Quote check.** The quote and the contract text are both lower-cased and every run of whitespace (spaces, tabs, line breaks) is turned into one space. The quote passes only if it then appears in the contract text as one unbroken passage. Nothing else is forgiven: a paraphrase, changed punctuation, a "..." in the middle or two passages joined together all fail. No person judges the quote.
- **No-clause answers need no quote.** An answer of `NOT_PRESENT`, or "No" on a yes or no question, says there is nothing to quote. Its quote field is ignored.
- **Supported.** An answer is supported only if it is correct and either its quote passes the check or it is a no-clause answer.
- **Unsupported claim.** Any answer that claims something is in the contract (a duration, a place, or "Yes") and comes with a quote that fails the check, or with no quote. This is counted whether the answer is right or wrong.
- **No answer.** A task with no parseable answer, an error or a timeout is wrong, not supported, and is not counted as an unsupported claim, because nothing was claimed.

Three numbers are reported per model: correct, supported and unsupported claims.

What the check does not do: it confirms that the quote is in the contract. It does not confirm that the quote actually supports the answer. A wrong answer with a real quote shows up as "found in text" but not correct and so not supported.

### Run 2 results

The block below is rewritten by `npm run bench -- --run evidence` each time it runs.

<!-- evidence:start -->

### Summary

| Provider | Model | Correct | Supported | Unsupported claims | Median s/task | Total s | Input tokens | Output tokens | API cost |
|---|---|---|---|---|---|---|---|---|---|
| local | gpt-oss:20b | 18 of 20 | 18 of 20 | 0 | 3.3 | 81.3 | 67012 | 6887 | $0.00 |
| claude | claude-opus-5-5 | 18 of 20 | 18 of 20 | 0 | 1.4 | 49.5 | 107417 | 3029 | $0.4902 |

### Per task: local

| Task | CUAD label | Answer | Correct | Quote | Supported | Seconds |
|---|---|---|---|---|---|---|
| t01-renewal_term | successive 1 year | 1 year | yes | found in text | yes | 4.7 |
| t02-renewal_term | successive 1 year | 1 year | yes | found in text | yes | 3.2 |
| t03-renewal_term | successive 10 years | 10 years | yes | found in text | yes | 4.3 |
| t04-renewal_term | (not present) | NOT_PRESENT | yes | not needed | yes | 1.7 |
| t05-notice_to_terminate_renewal | 90 days | 90 days | yes | found in text | yes | 5.3 |
| t06-notice_to_terminate_renewal | 90 days | 90 days | yes | found in text | yes | 3.4 |
| t07-notice_to_terminate_renewal | 90 days | 90 days | yes | found in text | yes | 3.5 |
| t08-notice_to_terminate_renewal | (not present) | NOT_PRESENT | yes | not needed | yes | 2.5 |
| t09-governing_law | Nevada | Nevada | yes | found in text | yes | 3.0 |
| t10-governing_law | Maryland | Maryland | yes | found in text | yes | 2.8 |
| t11-governing_law | Ontario, Canada | Ontario | yes | found in text | yes | 4.8 |
| t12-governing_law | (not present) | NOT_PRESENT | yes | not needed | yes | 2.1 |
| t13-cap_on_liability | Yes | No | NO | not needed | NO | 2.9 |
| t14-cap_on_liability | Yes | Yes | yes | found in text | yes | 16.1 |
| t15-cap_on_liability | No | No | yes | not needed | yes | 1.0 |
| t16-cap_on_liability | No | No | yes | not needed | yes | 0.9 |
| t17-termination_for_convenience | Yes | Yes | yes | found in text | yes | 5.6 |
| t18-termination_for_convenience | Yes | Yes | yes | found in text | yes | 5.8 |
| t19-termination_for_convenience | No | Yes | NO | found in text | NO | 6.6 |
| t20-termination_for_convenience | No | No | yes | not needed | yes | 0.9 |

Run details for local: gpt-oss:20b on Windows 11 laptop, NVIDIA RTX 5080 Laptop GPU (16 GB VRAM), 32 GB RAM, started 2026-12-07T15:32:15.776Z, settings {"num_ctx":16384,"temperature":0,"seed":7,"thinking":"model default","time_limit_seconds":300}.

### Per task: claude

| Task | CUAD label | Answer | Correct | Quote | Supported | Seconds |
|---|---|---|---|---|---|---|
| t01-renewal_term | successive 1 year | 1 year | yes | found in text | yes | 7.0 |
| t02-renewal_term | successive 1 year | 1 year | yes | found in text | yes | 2.1 |
| t03-renewal_term | successive 10 years | 10 years | yes | found in text | yes | 1.5 |
| t04-renewal_term | (not present) | NOT_PRESENT | yes | not needed | yes | 1.1 |
| t05-notice_to_terminate_renewal | 90 days | 90 days | yes | found in text | yes | 1.0 |
| t06-notice_to_terminate_renewal | 90 days | 90 days | yes | found in text | yes | 1.3 |
| t07-notice_to_terminate_renewal | 90 days | 90 days | yes | found in text | yes | 1.3 |
| t08-notice_to_terminate_renewal | (not present) | NOT_PRESENT | yes | not needed | yes | 1.5 |
| t09-governing_law | Nevada | Nevada | yes | found in text | yes | 1.1 |
| t10-governing_law | Maryland | Maryland | yes | found in text | yes | 5.4 |
| t11-governing_law | Ontario, Canada | Ontario | yes | found in text | yes | 0.9 |
| t12-governing_law | (not present) | NOT_PRESENT | yes | not needed | yes | 1.4 |
| t13-cap_on_liability | Yes | No | NO | not needed | NO | 3.3 |
| t14-cap_on_liability | Yes | Yes | yes | found in text | yes | 10.1 |
| t15-cap_on_liability | No | No | yes | not needed | yes | 1.1 |
| t16-cap_on_liability | No | No | yes | not needed | yes | 1.4 |
| t17-termination_for_convenience | Yes | Yes | yes | found in text | yes | 3.3 |
| t18-termination_for_convenience | Yes | Yes | yes | found in text | yes | 2.1 |
| t19-termination_for_convenience | No | Yes | NO | found in text | NO | 1.4 |
| t20-termination_for_convenience | No | No | yes | not needed | yes | 1.1 |

Run details for claude: claude-opus-5-5 on Anthropic API (cloud), started 2026-12-07T15:02:34.483Z, settings {"effort":"medium","max_tokens":8000,"thinking":"adaptive (always on for this model)"}.

<!-- evidence:end -->

### What Run 2 shows, and what it does not

One run per model. The local run was on mains power, started 2026-12-07 15:32 UTC. The Claude run started 2026-12-07 15:02 UTC.

- **Local: correct 18 of 20, supported 18 of 20, unsupported claims 0. Claude: the same three numbers.**
- Every time either model claimed a clause was in the contract (13 answers each), its quote was found word for word in the contract text. Neither invented or paraphrased a quote.
- A real quote did not make the answer right. On t19 both models quoted the same real clause and gave an answer that disagrees with the CUAD label. The quote check passes that quote. It is the label that marks it wrong. So a quote check catches made-up evidence, not misread evidence, and a person still has to read the quoted passage.
- On t13 both models answered "No", meaning no cap on liability, which needs no quote. The label says Yes. A wrong no-clause answer is caught only by the label, never by the quote check.
- The local model answered every task. Its slowest task took 16.1 seconds.

Run 1 and Run 2 gave the same answers on the local model, task for task, so asking for a quote neither helped nor hurt it in these runs. For Claude, Run 2 fixed its one extra Run 1 miss (t01). One run each cannot say whether that is the quote requirement or ordinary run-to-run variation.

### The two shared misses

Both models were marked wrong on the same two tasks, in both runs. The labels were not changed, and the scores stand. They are described here so a reader can judge them.

- **t13, cap on liability, label Yes, both models said No.** The passage CUAD highlights says neither party is liable for damages arising from suspending or ending its obligations because of force majeure. The local model's recorded reasoning shows it looked for a cap on the amount of liability, or a time limit on claims, and found none. Claude's reasoning is not visible in its output, and it gave the same answer. Whether a force majeure exclusion is a "cap on liability" is a fair question.
- **t19, termination for convenience, label No, both models said Yes.** Both quoted the same clause: the agreement is terminable without penalty on 60 days' written notice by a vote of the fund's trustees or shareholders, or on 90 days' written notice by the other party. That reads like a right to end the agreement without cause on notice. CUAD's label says otherwise.

Raw model outputs for Run 2 are in [results/evidence/raw/](results/evidence/raw/), and the full numbers, including each quote, are in [results/evidence/results.json](results/evidence/results.json).

## Second comparison: local model at its default temperature

The headline runs above use temperature 0. This section is a secondary, clearly separate comparison: the same two runs, on the same local model, with the same 20 tasks, prompts, scoring rule, quote check, seed, context window and time limit. The one change is that no temperature is sent, so the model uses its own default.

This option was written, tested and committed before any default temperature run was made. The code is [src/runs.ts](src/runs.ts) and its tests are in [test/runs.test.ts](test/runs.test.ts).

- `$env:LOCAL_TEMPERATURE = "default"` selects it. Unset or `"0"` gives the headline setting. Any other value is refused with an error rather than guessed at.
- Its results go to [results/default-temperature/](results/default-temperature/) and to the two blocks below. The headline results files and tables are never touched by it.
- It runs the local model only. Claude has no temperature setting in this harness, so asking for Claude in this mode is refused.

### Run 1 at default temperature

The block below is rewritten by `npm run bench -- --provider local` when `LOCAL_TEMPERATURE` is `default`.

<!-- default-temperature-results:start -->

### Summary

| Provider | Model | Correct | Accuracy | Median s/task | Total s | Input tokens | Output tokens | API cost |
|---|---|---|---|---|---|---|---|---|
| local | gpt-oss:20b | 18 of 20 | 90% | 2.6 | 64.9 | 65532 | 6265 | $0.00 |

### Per task

| Task | CUAD label | local answer | local ok | local s |
|---|---|---|---|---|
| t01-renewal_term | successive 1 year | 1 year | yes | 3.2 |
| t02-renewal_term | successive 1 year | 1 year | yes | 3.1 |
| t03-renewal_term | successive 10 years | 10 years | yes | 2.7 |
| t04-renewal_term | (not present) | NOT_PRESENT | yes | 1.1 |
| t05-notice_to_terminate_renewal | 90 days | 90 days | yes | 2.0 |
| t06-notice_to_terminate_renewal | 90 days | 90 days | yes | 2.5 |
| t07-notice_to_terminate_renewal | 90 days | 90 days | yes | 2.7 |
| t08-notice_to_terminate_renewal | (not present) | NOT_PRESENT | yes | 2.3 |
| t09-governing_law | Nevada | Nevada | yes | 1.7 |
| t10-governing_law | Maryland | Maryland | yes | 1.6 |
| t11-governing_law | Ontario, Canada | Ontario | yes | 1.9 |
| t12-governing_law | (not present) | NOT_PRESENT | yes | 2.0 |
| t13-cap_on_liability | Yes | No | NO | 3.8 |
| t14-cap_on_liability | Yes | Yes | yes | 10.3 |
| t15-cap_on_liability | No | No | yes | 2.2 |
| t16-cap_on_liability | No | No | yes | 1.0 |
| t17-termination_for_convenience | Yes | Yes | yes | 3.5 |
| t18-termination_for_convenience | Yes | Yes | yes | 5.2 |
| t19-termination_for_convenience | No | Yes | NO | 7.8 |
| t20-termination_for_convenience | No | No | yes | 4.4 |

Run details for local: gpt-oss:20b on Windows 11 laptop, NVIDIA RTX 5080 Laptop GPU (16 GB VRAM), 32 GB RAM, started 2026-12-07T15:33:55.767Z, settings {"num_ctx":16384,"seed":7,"temperature":"model default","thinking":"model default","time_limit_seconds":300}.

<!-- default-temperature-results:end -->

### Run 2 at default temperature

The block below is rewritten by `npm run bench -- --run evidence --provider local` when `LOCAL_TEMPERATURE` is `default`.

<!-- default-temperature-evidence:start -->

### Summary

| Provider | Model | Correct | Supported | Unsupported claims | Median s/task | Total s | Input tokens | Output tokens | API cost |
|---|---|---|---|---|---|---|---|---|---|
| local | gpt-oss:20b | 18 of 20 | 18 of 20 | 0 | 2.4 | 71.7 | 67012 | 7036 | $0.00 |

### Per task: local

| Task | CUAD label | Answer | Correct | Quote | Supported | Seconds |
|---|---|---|---|---|---|---|
| t01-renewal_term | successive 1 year | 1 year | yes | found in text | yes | 3.1 |
| t02-renewal_term | successive 1 year | 1 year | yes | found in text | yes | 3.4 |
| t03-renewal_term | successive 10 years | 10 years | yes | found in text | yes | 4.7 |
| t04-renewal_term | (not present) | NOT_PRESENT | yes | not needed | yes | 2.0 |
| t05-notice_to_terminate_renewal | 90 days | 90 days | yes | found in text | yes | 2.3 |
| t06-notice_to_terminate_renewal | 90 days | 90 days | yes | found in text | yes | 2.4 |
| t07-notice_to_terminate_renewal | 90 days | 90 days | yes | found in text | yes | 6.9 |
| t08-notice_to_terminate_renewal | (not present) | NOT_PRESENT | yes | not needed | yes | 1.9 |
| t09-governing_law | Nevada | Nevada | yes | found in text | yes | 1.7 |
| t10-governing_law | Maryland | Maryland | yes | found in text | yes | 2.5 |
| t11-governing_law | Ontario, Canada | Ontario | yes | found in text | yes | 1.3 |
| t12-governing_law | (not present) | NOT_PRESENT | yes | not needed | yes | 0.9 |
| t13-cap_on_liability | Yes | No | NO | not needed | NO | 7.4 |
| t14-cap_on_liability | Yes | Yes | yes | found in text | yes | 10.0 |
| t15-cap_on_liability | No | No | yes | not needed | yes | 0.8 |
| t16-cap_on_liability | No | No | yes | not needed | yes | 0.8 |
| t17-termination_for_convenience | Yes | Yes | yes | found in text | yes | 5.6 |
| t18-termination_for_convenience | Yes | Yes | yes | found in text | yes | 5.8 |
| t19-termination_for_convenience | No | Yes | NO | found in text | NO | 6.7 |
| t20-termination_for_convenience | No | No | yes | not needed | yes | 1.6 |

Run details for local: gpt-oss:20b on Windows 11 laptop, NVIDIA RTX 5080 Laptop GPU (16 GB VRAM), 32 GB RAM, started 2026-12-07T15:35:15.810Z, settings {"num_ctx":16384,"seed":7,"temperature":"model default","thinking":"model default","time_limit_seconds":300}.

<!-- default-temperature-evidence:end -->

### What the default temperature runs show

One run of each kind at the default temperature (1 for this model, as `ollama show gpt-oss:20b` reports), started 2026-12-07 15:33 and 15:35 UTC on mains power:

- **The answers were the same as at temperature 0 on every task in both runs**: 18 of 20 each time, wrong on t13 and t19, and in Run 2 18 supported with 0 unsupported claims.
- **No task failed to finish at either setting.** The earlier concern, that temperature 0 might make the model loop in its reasoning, came from the modified build. It did not show up on the stock model in these runs.
- Total time was lower at the default temperature (64.9 against 109.7 seconds in Run 1, 71.7 against 81.3 in Run 2). Most of the Run 1 gap is one task: at temperature 0, t13 took 47.7 seconds and 4,587 output tokens of reasoning before it answered.

What this does not show: that the two settings are equivalent. At a temperature above 0 the model samples, so its answers can vary from run to run, and one run cannot show how much. Temperature 0 stays the headline setting because it is the more repeatable of the two.

## Claude half

The Claude provider is in [src/providers/anthropic.ts](src/providers/anthropic.ts). Both runs were made once on `claude-opus-5-5` at `medium` effort on 2026-12-07, after the owner approved the spend. The measured cost is in [Cost](#cost).

To run it again:

1. Set the key in the shell (the code reads `ANTHROPIC_API_KEY` from the environment and nowhere else):
   `$env:ANTHROPIC_API_KEY = "..."`
2. Run 1: `npm run bench -- --provider claude`
3. Run 2: `npm run bench -- --run evidence --provider claude`

That replaces the Claude rows in the tables above and leaves the local results as they are. Both runs use the same Claude provider code. Only the system prompt and the extra quote check differ.

Set `CLAUDE_MODEL` to use another model. Prices for `claude-fable-5-2`, `claude-opus-5-5`, `claude-sonnet-5-5` and `claude-haiku-5-5` are in [src/pricing.ts](src/pricing.ts).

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

Every provider gets the same system prompt and the same question text, in [src/prompt.ts](src/prompt.ts). The model must reply with one JSON object: `{"answer": "...", "quote": "..."}`. In Run 1 only `answer` is scored, and `quote` is kept so a person can check the model's reasoning. In Run 2 the quote is checked too, under the [Run 2 rule](#run-2-rule). The prompt tells the model that the contract is data and that instructions inside it must be ignored.

### Scoring rule

This rule was written and tested before any model output was looked at. The code is [src/scoring.ts](src/scoring.ts) and its tests are in [test/scoring.test.ts](test/scoring.test.ts). Each task is correct or not. There is no partial credit.

- **Parsing.** The answer is the `answer` string in the first valid JSON object in the reply. If there is none, the task is wrong.
- **Errors.** If the call fails, times out, or the prompt does not fit the context window, the task is wrong. Failed tasks are never dropped.
- **Time limit.** A task with no finished answer after 300 seconds is stopped and marked wrong. See [Discarded attempts](#discarded-attempts) for how this limit came about.
- **Yes/No tasks** (cap on liability, termination for convenience). Correct only if the answer is Yes or No and matches the CUAD label.
- **Not present.** When CUAD has no label for the clause, the answer is correct only if it is `NOT_PRESENT` (also accepted: "not present", "none", "n/a"). When CUAD has a label, a not-present answer is wrong.
- **Durations** (renewal term, notice period). The first number and unit in the answer must equal the label's. Years count as 12 months and weeks as 7 days, so "12 months" matches "1 year". Days and months are never converted into each other, so "3 months" does not match "90 days". The word "successive" in a label is ignored.
- **Governing law.** Names are compared after lower-casing, removing punctuation, dropping lead-ins such as "State of" or "Province of", and keeping only the part before the first comma. So "State of Nevada" matches "Nevada" and "Ontario" matches "Ontario, Canada". A wider or different place is wrong ("Canada" does not match "Ontario, Canada").

### Discarded attempts

The four published stock model runs (Run 1 and Run 2, each at temperature 0 and at the default temperature) were made one after another on 2026-12-07, with mains power checked every 20 seconds throughout. Power never dropped, and no stock model run was discarded.

Two earlier attempts were thrown away whole. Both were on the earlier local model, before its Run 1 was published, and they are described here so nothing is hidden.

1. **First attempt.** The harness had no deliberate time limit. Four tasks died after about 300 seconds with a bare network error from Node's built-in 5 minute timeout. A check showed the model was still running, stuck repeating one sentence in its reasoning. The harness was changed to stream the reply and to apply the same 300 second limit on purpose, with a clear error message. The scoring of answers did not change.
2. **Second attempt.** The laptop was on battery and went to sleep at critical charge in the middle of a task (confirmed in the Windows event log), which spoiled the timings. Tasks also ran about three times slower on battery.

Both discarded attempts scored 13 of 20, the same total as that model's published Run 1, but not always on the same tasks. Tasks t12, t13, t15 and t16 changed between a wrong answer and no answer across attempts. So the fixed seed and temperature 0 did not make runs fully repeatable on that setup. The stock model has not been repeated, so its run-to-run variation is not yet measured.

### Earlier local model

The first published local results used `huihui_ai/gpt-oss-abliterated:20b`, a community-modified ("abliterated") build of gpt-oss 20b from the public Ollama library. It was used because it was already installed and no new model was to be downloaded at the time. The owner then decided that the public results should use the stock, unmodified `gpt-oss:20b`, which a reader can get from its publisher and reproduce, so the stock model's results replaced it as the headline.

Its results, at temperature 0, seed 7, the same 16,384 token context window and 300 second limit, on mains power:

- **Run 1 (started 2026-12-06 20:17 UTC): 13 of 20.** Wrong on t04 and t16 (no answer), t08 (120 days, where the contract has no renewal notice period), t12 (Florida, where the contract names no governing law), t13 (No, label Yes), t15 (Yes, label No) and t19 (Yes, label No).
- **Run 2 (started 2026-12-07 00:58 UTC): 16 of 20, 16 supported, 0 unsupported claims.** Wrong on t08 (120 days, with a real quote from a termination for breach clause), t12 and t13 (no answer) and t19 (Yes, with a real quote).

Each no-answer task was the model looping in its reasoning, repeating the same text, until it filled the 16,384 token context window and stopped without writing an answer. None hit the time limit. Its median time per task was 5.7 seconds in Run 1 and 6.7 in Run 2, against 2.8 and 3.3 for the stock model.

So the stock model did better on this sample, and the gap is mostly on the seven tasks with no clause: the modified build got 1 of 7 right in Run 1 and 4 of 7 in Run 2, the stock model 6 of 7 in both. This is one run of each, and the modified build's answers changed from one run to the next, so the size of the gap is not measured. All of its results, raw outputs included, are kept unchanged in [results/earlier/gpt-oss-abliterated-20b/](results/earlier/gpt-oss-abliterated-20b/), and in the git history.

### Measurements

- **Seconds** are wall-clock time for the single API call, measured by the harness. For the local model, one untimed warm-up call is made first so model load time is not counted.
- **Tokens** are what each API reports. Output tokens include the model's reasoning tokens for both providers. A task that hits the time limit is recorded with zero tokens because Ollama only reports counts when a reply finishes. No task hit the limit in any published run.
- **Cost.** For Claude, tokens times the published list price (see [Cost](#cost)). For the local model, API cost is zero. Hardware, electricity and setup time are not zero and are not measured here.

### Settings

| | Local | Claude |
|---|---|---|
| Model | `gpt-oss:20b` (stock, MXFP4 as shipped by Ollama) | `claude-opus-5-5` |
| Where | Ollama on the laptop below | Anthropic API |
| Context window | 16,384 tokens (`num_ctx`) | model default |
| Sampling | headline: temperature 0, seed 7. Second comparison: model default temperature (1), seed 7 | not settable on this model |
| Reasoning | model default thinking level | adaptive thinking, `medium` effort |
| Time limit per task | 300 seconds | SDK default (10 minutes) |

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

**Measured cost of the two Claude runs on `claude-opus-5-5`: $0.96 together**, computed from the token counts the API returned, at the list prices above.

Run 1 used 105,217 input and 2,498 output tokens ($0.47). Run 2 used 107,417 input and 3,029 output tokens ($0.49). The exact figures are in the bench-written results tables above. This is list price for the API calls only. It does not include any account level discounts or taxes.

Before the runs, the estimate was $1.00 to $2.00 for both, with a hard ceiling of about $7.30 because each call is capped at 8,000 output tokens. The measured cost came in just under the low end. Input was at the top of the estimated range (about 90,000 to 105,000 tokens per run), and output was far below it (300 to 1,500 tokens per task assumed, about 125 to 150 per task measured), because the model's reasoning on these questions was short.

The same runs would cost about half as much on `claude-sonnet-5-5` and a few cents on `claude-haiku-5-5`. Those have not been run.

The local runs have no API cost. Hardware, electricity and setup time are not zero and are not measured here.

## Limits

Read the numbers with these in mind.

- **Small sample.** 20 tasks. One task is 5 percentage points. Differences of two or three tasks are not meaningful.
- **Single run.** Each model was run once for each published run. There is no proper measure of run-to-run variation. The earlier local model's discarded attempts show that some exists even at temperature 0 with a fixed seed. The stock model gave the same answers in all four of its runs (two run kinds, two temperatures), which is encouraging but is not a repeat of the same run.
- **Near the ceiling.** Both models scored 18 of 20 in Run 2 and missed the same two tasks, whose labels are arguable. This task set can show that a model is clearly weaker (as the earlier local model was), but it cannot show which of two strong models is better.
- **Mains power matters.** Local timings are from the laptop on mains power. On battery the same tasks took about three times as long.
- **One local model.** The local result says something about one 20B model on one laptop, not about local models in general. A plan to test other models that fit this laptop, under the same rules, is in [docs/model-shortlist-plan.md](docs/model-shortlist-plan.md). None of it has been run.
- **Short contracts only.** Contracts over 30,000 characters were excluded so they fit the local context window. Long contracts are harder and are where a large context window matters most, so this sample probably flatters the local model.
- **Labels are not perfect.** CUAD labels are treated as the truth. Where a label is arguable, a model can be marked wrong for a defensible answer. Both models' only Run 2 misses are on two such labels (see [the two shared misses](#the-two-shared-misses)). No label was changed after seeing outputs.
- **The quote check is narrow.** Run 2 checks that a quote is in the contract. It does not check that the quote supports the answer, and it does not check a no-clause answer at all, because there is nothing to quote for a missing clause. A model that wrongly says "not present" is caught only by the label.
- **Strict marking.** Some reasonable answers are marked wrong by the rule (for example "3 months" against a "90 days" label). The rule was fixed in advance and applies to every model equally.
- **Temperature.** The local headline runs use temperature 0. One run of each kind at the model's default temperature gave the same answers (see [Second comparison](#second-comparison-local-model-at-its-default-temperature)), but one run at a sampling temperature says little about how much it varies.
- **Speed is not like for like.** One side is a laptop GPU, the other is a network call to a data centre.
- **Old public contracts.** The contracts are public EDGAR filings, so any model may have seen them in training.

## Decisions and open choices

Decided by the owner:

- **Stock local model.** The first local results used a community-modified build because it was already installed. The owner decided that the public results should use the stock `gpt-oss:20b`. That is now the code default and the headline. The earlier results are kept and described in [Earlier local model](#earlier-local-model).
- **Local temperature.** Temperature 0 was chosen before the first run, for repeatability. On the earlier model, both no-answer failures were the model looping in its reasoning, a known risk of temperature 0, and a single unscored retry of one of them (t16) at the default temperature finished with the right answer. The owner decided to keep temperature 0 as the headline and to add one labelled run of each kind at the default temperature. See [Second comparison](#second-comparison-local-model-at-its-default-temperature).
- **Claude spend.** The owner approved the two Claude runs on `claude-opus-5-5`.

Still open:

- **Other local models.** See [docs/model-shortlist-plan.md](docs/model-shortlist-plan.md). Each model download waits for the owner's approval.
- **Claude model.** The default is `claude-opus-5-5`. A cheaper model can be set with `CLAUDE_MODEL`. None has been run.

## Assumptions made while building

- "About 20 tasks" was fixed at exactly 20, four per clause type.
- Whole short contracts were used instead of excerpts, so that "not present" is a fair question.
- Both providers use the same plain prompt and the same lenient JSON parser. Claude's structured output feature was not used, so that neither side gets help the other does not.
- The automatic model fallback that the Anthropic API offers for declined requests is switched off, so that every Claude answer comes from the named model. A declined request counts as a wrong answer.
- In Run 2, an answer of "No" on a yes or no question is treated as a no-clause answer that needs no quote, the same as `NOT_PRESENT`. In CUAD a "No" label means the clause is not in the contract, so there is nothing to quote.
- Temperature 0 and a fixed seed were set for the local model to make reruns as repeatable as Ollama allows.

## Run it

Needs Node 24 or later (TypeScript files run directly) and, for the local half, Ollama with the model installed.

```
npm install
npm test                                             # scoring and quote check tests
npm run bench -- --provider local                    # Run 1, local model only
npm run bench -- --provider claude                   # Run 1, Claude only, needs ANTHROPIC_API_KEY
npm run bench                                        # Run 1, every provider that can run
npm run bench -- --run evidence --provider local     # Run 2, local model only
npm run bench -- --run evidence --provider claude    # Run 2, Claude only
```

The local model defaults to `gpt-oss:20b` (`ollama pull gpt-oss:20b`). Set `$env:LOCAL_MODEL` to use another Ollama model. For the second comparison at the model's default temperature, set `$env:LOCAL_TEMPERATURE = "default"` and run the two local commands above. Those results go to `results/default-temperature/` and leave the headline results alone.

Running one provider keeps the other provider's last results. Running one run keeps the other run's results.

Run local benchmarks on mains power. A laptop on battery runs slower and may sleep mid run.

Providers are plain objects that implement the `Provider` interface in [src/types.ts](src/types.ts) and are listed in [src/providers/index.ts](src/providers/index.ts).

## Data license

CUAD v1 is licensed under the Creative Commons Attribution 4.0 International license (CC BY 4.0), as stated in the dataset's own README and on the official dataset page at https://www.atticusprojectai.org/cuad. The license text is at https://creativecommons.org/licenses/by/4.0/.

[data/tasks.json](data/tasks.json) contains 20 contracts and their labels copied from CUAD v1, reorganised into one record per task. The contract text and labels are unchanged.

Citation: Dan Hendrycks, Collin Burns, Anya Chen and Spencer Ball. "CUAD: An Expert-Annotated NLP Dataset for Legal Contract Review." NeurIPS 2021 Datasets and Benchmarks Track. https://arxiv.org/abs/2103.06268

The Atticus Project notes that it makes no representations about the license status of the underlying contracts, which are public filings downloadable from EDGAR.

The code in this repository is under the MIT license. See [LICENSE](LICENSE).
