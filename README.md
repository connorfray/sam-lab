# SAM Lab: local versus cloud contract extraction

A small scorecard for contract clause extraction. It runs the same 20 questions about real commercial contracts against a local model (through Ollama) and against Claude (through the Anthropic API), then reports accuracy, speed and cost side by side.

The questions are the ones a sourcing or contracts manager asks first: what is the renewal term, how much notice stops a renewal, which law governs, is liability capped, and can a party walk away without cause.

It has two runs. Run 1 scores the answer only. Run 2 also makes the model back each answer with a word for word quote from the contract, and the harness checks that the quote is really there.

**Status: both runs have been run on the local model. The Claude half of both runs is built but has not been run. See [Claude results pending](#claude-results-pending).**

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

On the local model, one run on mains power, started 2026-12-07 00:58 UTC:

- **Correct: 16 of 20. Supported: 16 of 20. Unsupported claims: 0.**
- Every time the model claimed a clause was in the contract (14 answers), its quote was found word for word in the contract text. It did not invent or paraphrase a quote once.
- A real quote did not make the answer right. On t08 and t19 the model quoted real contract text and still gave an answer that disagrees with the CUAD label. The quote check passes those quotes. It is the label that marks them wrong. So a quote check catches made-up evidence, not misread evidence, and a person still has to read the quoted passage.
- Two tasks (t12 and t13) got no answer. As in Run 1, the model looped in its reasoning until the 16,384 token context window was full. They count as wrong. Neither hit the 300 second limit.
- All four of the no-clause answers the model gave (t04, t15, t16, t20) were correct.

Do not read 16 against Run 1's 13 as proof that asking for a quote makes this model more accurate. It is one run of 20 tasks, and the [discarded attempts](#discarded-attempts) show that this setup changes which tasks fail from one run to the next with no change to the prompt. In Run 2 the tasks t04, t15 and t16 came out right where Run 1 had them wrong, while t12 and t13 went from a wrong answer to no answer. Repeated runs would be needed to say whether the difference is real.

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

## Claude results pending

The Claude provider is in [src/providers/anthropic.ts](src/providers/anthropic.ts). It has been type-checked but **never called**, because no API key was set on the machine when this was built and the spend had not been approved. No Claude numbers appear anywhere in this repository until that run happens.

To run it:

1. Set the key in the shell (the code reads `ANTHROPIC_API_KEY` from the environment and nowhere else):
   `$env:ANTHROPIC_API_KEY = "..."`
2. Run 1: `npm run bench -- --provider claude`
3. Run 2: `npm run bench -- --run evidence --provider claude`

That adds the Claude rows to the tables above and leaves the local results as they are. Both runs use the same Claude provider code. Only the system prompt and the extra quote check differ.

Default model: `claude-opus-5-5` at `medium` effort. Set `CLAUDE_MODEL` to use another model. Prices for `claude-fable-5-2`, `claude-opus-5-5`, `claude-sonnet-5-5` and `claude-haiku-5-5` are in [src/pricing.ts](src/pricing.ts).

Estimated cost of both Claude runs: see [Cost](#cost).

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

The Run 1 results come from one complete run with the final code, on mains power, started 2026-12-06 20:17 UTC. Two earlier attempts were thrown away whole, and they are described here so nothing is hidden.

1. **First attempt.** The harness had no deliberate time limit. Four tasks died after about 300 seconds with a bare network error from Node's built-in 5 minute timeout. A check showed the model was still running, stuck repeating one sentence in its reasoning. The harness was changed to stream the reply and to apply the same 300 second limit on purpose, with a clear error message. The scoring of answers did not change.
2. **Second attempt.** The laptop was on battery and went to sleep at critical charge in the middle of a task (confirmed in the Windows event log), which spoiled the timings. Tasks also ran about three times slower on battery.

Both discarded attempts scored 13 of 20, the same total as the final run, but not always on the same tasks. Tasks t12, t13, t15 and t16 changed between a wrong answer and no answer across attempts. So the fixed seed and temperature 0 did not make runs fully repeatable on this setup.

### What the no-answer failures are

In Run 1, two tasks (t04 and t16) show "(no parseable answer)". In both, the model looped in its reasoning, repeating the same text, until it filled the 16,384 token context window and stopped without writing an answer. Both are tasks where the correct answer is "not present" or "No". They count as wrong. The raw files in `results/raw/local/` show the loops.

### Measurements

- **Seconds** are wall-clock time for the single API call, measured by the harness. For the local model, one untimed warm-up call is made first so model load time is not counted.
- **Tokens** are what each API reports. Output tokens include the model's reasoning tokens for both providers. A task that hits the time limit is recorded with zero tokens because Ollama only reports counts when a reply finishes. No task hit the limit in the final run.
- **Cost.** For Claude, tokens times the published list price (see [Cost](#cost)). For the local model, API cost is zero. Hardware, electricity and setup time are not zero and are not measured here.

### Settings

| | Local | Claude (pending) |
|---|---|---|
| Model | `huihui_ai/gpt-oss-abliterated:20b` | `claude-opus-5-5` |
| Where | Ollama on the laptop below | Anthropic API |
| Context window | 16,384 tokens (`num_ctx`) | model default |
| Sampling | temperature 0, seed 7 | not settable on this model |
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

**Estimate for the two pending Claude runs together on `claude-opus-5-5`: about $1.00 to $2.00, or $0.50 to $1.00 for each run.** This is an estimate, not a measurement. The figures below are for one run of 20 tasks.

- Input: the 20 prompts total about 310,000 characters. At roughly 3 to 3.5 characters per token for this kind of text, that is about 90,000 to 105,000 input tokens, or $0.36 to $0.42.
- Output: a short JSON answer plus the model's reasoning, assumed at 300 to 1,500 tokens per task, so 6,000 to 30,000 output tokens, or $0.12 to $0.60.
- Hard ceiling: each call is capped at 8,000 output tokens, so one run cannot cost more than about $3.65 even if every reply hits the cap, and both runs together cannot cost more than about $7.30.
- Run 2 sends the same contracts with a system prompt about 60 tokens longer and asks for a slightly longer quote. That adds well under a cent per task, so the same range is used for both runs.

The same runs would cost about half that on `claude-sonnet-5-5` and a few cents on `claude-haiku-5-5`. The real figure will be in the results table after the run, computed from the token counts the API returns.

## Limits

Read the numbers with these in mind.

- **Small sample.** 20 tasks. One task is 5 percentage points. Differences of two or three tasks are not meaningful.
- **Single run.** Each task was run once per model in each published run. Run 1 and Run 2 are one run each. There is no proper measure of run-to-run variation, and the discarded attempts show that some exists.
- **Mains power matters.** Local timings are from the laptop on mains power. On battery the same tasks took about three times as long.
- **One local model.** The local result says something about one 20B model on one laptop, not about local models in general. A plan to test other models that fit this laptop, under the same rules, is in [docs/model-shortlist-plan.md](docs/model-shortlist-plan.md). None of it has been run.
- **Modified local model.** The local model is a community-modified ("abliterated") build of gpt-oss 20b from the public Ollama library, not the stock release. Its accuracy may differ from the stock model. See [Open choices](#open-choices).
- **Short contracts only.** Contracts over 30,000 characters were excluded so they fit the local context window. Long contracts are harder and are where a large context window matters most, so this sample probably flatters the local model.
- **Labels are not perfect.** CUAD labels are treated as the truth. Where a label is arguable, a model can be marked wrong for a defensible answer. No label was changed after seeing outputs.
- **The quote check is narrow.** Run 2 checks that a quote is in the contract. It does not check that the quote supports the answer, and it does not check a no-clause answer at all, because there is nothing to quote for a missing clause. A model that wrongly says "not present" is caught only by the label.
- **Strict marking.** Some reasonable answers are marked wrong by the rule (for example "3 months" against a "90 days" label). The rule was fixed in advance and applies to every model equally.
- **Temperature 0 on the local model.** See [Open choices](#open-choices). The two local no-answer failures may be an effect of this setting, not of the model's ability to read contracts.
- **Speed is not like for like.** One side is a laptop GPU, the other is a network call to a data centre.
- **Old public contracts.** The contracts are public EDGAR filings, so any model may have seen them in training.

## Open choices

- **Stock local model.** The local half used `huihui_ai/gpt-oss-abliterated:20b` because it was already installed and no new model was to be downloaded for this build. The owner has decided to rerun both runs on the stock, unmodified `gpt-oss:20b` and to make those the headline local results. The code default is now `gpt-oss:20b`. Until those runs are in, the tables above still show the modified model.
- **Local temperature.** The local run used temperature 0 for repeatability. That choice was made before the run. It may hurt this model: both no-answer failures in the results are the model looping in its reasoning, which is a known risk of temperature 0. As a single unscored check, one of those tasks (t16) was retried once at the model's own default temperature, and it finished with the answer that matches the label. That is one try on one task, not a result. The owner has decided to keep temperature 0 as the headline and to add one labelled run of each kind at the default temperature. See [Second comparison](#second-comparison-local-model-at-its-default-temperature).
- **Claude model.** The default is `claude-opus-5-5`. A cheaper model can be set with `CLAUDE_MODEL`.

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

Running one provider keeps the other provider's last results. Running one run keeps the other run's results.

Providers are plain objects that implement the `Provider` interface in [src/types.ts](src/types.ts) and are listed in [src/providers/index.ts](src/providers/index.ts).

## Data license

CUAD v1 is licensed under the Creative Commons Attribution 4.0 International license (CC BY 4.0), as stated in the dataset's own README and on the official dataset page at https://www.atticusprojectai.org/cuad. The license text is at https://creativecommons.org/licenses/by/4.0/.

[data/tasks.json](data/tasks.json) contains 20 contracts and their labels copied from CUAD v1, reorganised into one record per task. The contract text and labels are unchanged.

Citation: Dan Hendrycks, Collin Burns, Anya Chen and Spencer Ball. "CUAD: An Expert-Annotated NLP Dataset for Legal Contract Review." NeurIPS 2021 Datasets and Benchmarks Track. https://arxiv.org/abs/2103.06268

The Atticus Project notes that it makes no representations about the license status of the underlying contracts, which are public filings downloadable from EDGAR.

The code in this repository is under the MIT license. See [LICENSE](LICENSE).
