# Plan: testing other local models

Status: **plan only. Nothing in this document has been run, and no model named here has been downloaded.** Step 1 below waits for the owner's approval.

## Why

The local results in the [README](../README.md) show a pattern: the local model finds clauses that are in the contract, but it also gives a clause where the contract has none, or fails to answer at all on those tasks. A contracts manager can live with a model that sometimes misses a clause if a person checks its quotes. A model that invents a renewal term or a notice period that is not in the contract is much harder to live with.

The aim of this plan is to find out, on the same 20 tasks and under the same rules, whether another model that runs on this laptop does better, so that a recommendation can name a model that works and say what "works" was measured to mean.

## The laptop

Windows 11, NVIDIA RTX 5080 Laptop GPU with 16 GB of VRAM, 32 GB of system RAM, Ollama 0.40.21. A model whose download is under about 13 GB should fit in VRAM with the 16,384 token context window this benchmark uses. A larger model still runs, but Ollama puts part of it in system RAM, and it is slower. Mixture of experts models (tags with `a3b` or `a4b` in the name, meaning only a few billion parameters are active for each token) usually cope with that much better than dense models of the same download size.

## Candidates

Names, tags, sizes and context windows below were read from the Ollama library pages (https://ollama.com/library and each model's `/tags` page) on **2026-12-07**. They were not taken from memory. Sizes are download sizes for the default tag named, as the library shows them. They can change when a model page is updated, so check again just before downloading.

Already installed, no download needed: `gpt-oss:20b` (14 GB, 128K context). This is the baseline.

### First batch (recommended for approval)

| # | Ollama tag | Download | Context (library) | Fits in 16 GB VRAM? | Reasoning ("thinking") |
|---|---|---|---|---|---|
| 1 | `qwen3.5:9b` | 6.6 GB | 256K | Yes | Yes |
| 2 | `gemma4:12b` | 7.7 to 8.0 GB | 256K | Yes | Yes |
| 3 | `phi4:14b` | 9.1 GB | 16K | Yes | No |
| 4 | `mistral-small3.2:24b` | 15 GB | 128K | Close to the limit, may spill a little into system RAM | No |
| 5 | `gemma4:26b` (mixture of experts, `26b-a4b`) | 16 to 19 GB | 256K | No, partly in system RAM | Yes |

First batch total: about 45 to 48 GB of downloads.

Why each one:

1. **`qwen3.5:9b`.** A current general model from a different family (Alibaba's Qwen) and small enough to run fast. If a 9B model matches the 20B baseline on these tasks, that is a useful finding for anyone with a smaller GPU.
2. **`gemma4:12b`.** A current general model from another family (Google's Gemma), sized to fit comfortably in VRAM. A second independent family makes it less likely that the result is one family's habit.
3. **`phi4:14b`.** Chosen as a contrast, not as a likely winner: it does not have a separate reasoning phase. Every no-answer failure seen so far came from the baseline model looping in its reasoning, so a model with no reasoning phase tests whether that failure goes away. Its context window is 16K, the same size the benchmark asks for, and the longest prompt in the task set was about 6,100 tokens on the baseline model's counting, so it fits. A different tokenizer may count somewhat more, which the harness will report as an error if it does not fit.
4. **`mistral-small3.2:24b`.** The largest dense model that roughly fits this GPU, also without a reasoning phase, from a third family (Mistral). Tests whether a larger non-reasoning model is more careful about saying "not present".
5. **`gemma4:26b`.** A mixture of experts model, so it should run at a usable speed even though it does not fit fully in VRAM. Tests whether a bigger model of the same family as candidate 2 is worth the extra size.

### Second batch (only if the first batch suggests it is worth it)

| # | Ollama tag | Download | Context (library) | Why it is not in the first batch |
|---|---|---|---|---|
| 6 | `qwen3.6:35b` (mixture of experts, `35b-a3b`) | 23 GB | 256K | Large download and partly in system RAM. Worth it only if `qwen3.5:9b` looks promising. |
| 7 | `qwen3.8:27b` | 18 GB | 256K | Dense, so it will be slow once part of it is in system RAM. Added to the library only days before this check. |
| 8 | `granite4.1:8b` | 5.3 GB | 128K | IBM's business-oriented model. Small and cheap to try, but no reasoning phase and less likely to beat the larger candidates. |

Second batch total: about 46 GB.

### Looked at and left out

- `nuextract` (2.2 GB): built for information extraction, but its library context window is 4K, too small for whole contracts.
- `nemotron-3-nano:30b` (18 to 24 GB): plausible, but it overlaps with the mixture of experts candidates above and is a larger download.
- Anything over about 25 GB, and every cloud tag: too slow on this laptop or not local.
- Community-modified ("abliterated" or uncensored) builds: the point is a model a reader can get from its publisher and reproduce.

## Step 1: downloads awaiting approval

Each download needs the owner's approval. Nothing is pulled until then. For the first batch the commands would be:

```
ollama pull qwen3.5:9b
ollama pull gemma4:12b
ollama pull phi4:14b
ollama pull mistral-small3.2:24b
ollama pull gemma4:26b
```

Approving some and not others is fine. The plan works with any subset.

## Step 2: harness change before any candidate run

The harness today keeps one result per provider and run kind, so a new model or a repeat would overwrite the published results. Before any candidate is run, one small change is written, tested and committed, in the same way the default temperature option was:

- A label (for example `$env:RESULTS_LABEL = "qwen3.5-9b-r1"`) that sends a run's results to `results/shortlist/<label>/` and `results/shortlist/<label>/evidence/`, and does not touch the README tables or the headline results.
- A short script that reads every labelled result folder and writes one comparison table, so the comparison is generated by code and not written by hand.

Nothing else changes: same 20 tasks in [data/tasks.json](../data/tasks.json), same prompts, same scoring rule, same quote check, same seed 7, same 16,384 token context window, same 300 second limit, thinking left at each model's default. The settings are recorded in each results file as now.

## Step 3: the runs

For each approved model, and for the `gpt-oss:20b` baseline:

1. Check mains power before each run: `Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.SystemInformation]::PowerStatus.PowerLineStatus` must say `Online`. A run during which power drops is discarded whole and repeated.
2. Run 1 and Run 2 at temperature 0 (the headline setting):
   ```
   $env:LOCAL_MODEL = "<tag>"
   $env:RESULTS_LABEL = "<tag>-r<n>"
   npm run bench -- --provider local
   npm run bench -- --run evidence --provider local
   ```
3. **Three repeats of each run.** The discarded attempts in the README showed that the same model with the same seed at temperature 0 gave different answers on four of 20 tasks from one run to the next. One run cannot tell a real difference from that noise. Three repeats is the least that shows whether a model's result is stable, and it keeps the time reasonable. The baseline already has one run of each kind, so it gets two more of each.
4. Time budget: one run of 20 tasks has taken 10 to 60 minutes. Six runs per model is about 1 to 6 hours. The first batch plus the baseline is roughly a day of laptop time, run in the background on mains power.
5. Default temperature: not repeated for every candidate. If a model loops in its reasoning at temperature 0 (no-answer failures), one extra run of each kind at its default temperature is made and reported separately, as the README does for the baseline.

Every run that finishes is reported, including bad ones. A run is only thrown away for a stated reason that has nothing to do with its score (power loss, the laptop sleeping, a crash of Ollama), and the reason is written down.

## What "works" means

These measures and thresholds are fixed here, before any candidate run. If the owner wants to change them, that happens before the runs, not after.

For each model, across its three repeats of each run (worst repeat and median repeat both reported):

| Measure | What it is | Threshold to be called "works" |
|---|---|---|
| Present clauses | Correct answers on the 13 tasks where the contract has the clause | At least 11 of 13 in the worst repeat |
| Not-present clauses | Correct answers on the 7 tasks where the right answer is "not present" or "No" | At least 6 of 7 in the worst repeat |
| No answer | Tasks with no parseable answer, an error or a timeout | At most 1 in any repeat |
| Unsupported claims (Run 2) | Claims of a clause whose quote is not found word for word in the contract | 0 in every repeat |
| Supported (Run 2) | Correct and backed by a found quote, or a correct no-clause answer | Reported, used to rank models that pass the rest |
| Stability | Tasks whose correct or wrong result changes between repeats | Reported. More than 3 is flagged as unstable. |
| Speed | Median and slowest seconds per task, on mains power | Median at most 30 seconds. Slowest reported. |

Present and not-present accuracy are reported separately on purpose. A single accuracy figure hides the failure that matters most here: a model can score well overall by finding every clause that exists while still inventing clauses that do not. The not-present threshold is the strict one for that reason.

A model that meets every threshold "works on this task set". A model that misses only the speed threshold is reported as accurate but slow. Ranking among models that work is by worst-repeat Run 2 supported count, then median seconds per task.

## How a recommendation would be worded

If at least one model works:

> On 20 short commercial contracts from CUAD, run three times each on a laptop with a 16 GB GPU, `<model>` was the most accurate local model tried. In its worst run it found `<a>` of 13 clauses that were in the contract, correctly said "not present" on `<b>` of 7 that were not, and every quote it gave was found word for word in the contract. Median time was `<s>` seconds per task. This is a small test on short contracts. Use it for first-pass review with a person checking every quoted passage, not as a replacement for reading the contract.

If none works:

> None of the `<n>` local models tried met the bar on this task set. The best, `<model>`, found `<a>` of 13 clauses that were present but wrongly reported a clause on `<c>` of 7 contracts that had none. On this evidence a local model of this size should not be relied on to say that a clause is absent.

Either way the recommendation links to the generated comparison table and to the raw outputs, names the models tried and the ones not tried, and repeats the limits from the README (20 tasks, short contracts only, CUAD labels taken as the truth, public contracts a model may have seen in training).

## What this plan does not cover

- Long contracts. All 20 tasks are under 30,000 characters. A model that works here may not work on a 100 page agreement.
- Other clause types. Only the five clause types in the README are tested.
- Claude. The Claude half of the benchmark is separate and still pending, as the README says.
