# Plan: testing other local models

Status: **plan only. Nothing in this document has been run, and no model named here has been downloaded.** Step 1 below waits for the owner's approval.

## Why

A contracts manager can live with a model that sometimes misses a clause if a person checks its quotes. A model that reports a renewal term or a notice period that is not in the contract is much harder to live with. So this plan measures both directions separately: clauses that are there, and clauses that are not.

The aim is to find out, on the same 20 tasks and under the same rules, which models that run on this laptop do the job, so that a recommendation can name models that work and say what "works" was measured to mean.

## What changed after the stock baseline (2026-12-07)

This plan was first written when the only local results were from a community-modified build of gpt-oss 20b, which reported a clause on four of the seven no-clause tasks in its Run 1 and gave no answer on two more. The plan then aimed to find a model that does better on no-clause tasks.

The stock `gpt-oss:20b` was then run once in each run kind (see the [README](../README.md)). It scored 18 of 20 in both runs: 12 of 13 present clauses, 6 of 7 no-clause tasks, no unanswered tasks, no unsupported claims, median 2.8 and 3.3 seconds per task. Claude (`claude-opus-5-5`) gave the same Run 2 answers on all 20 tasks, and both missed the same two tasks, whose CUAD labels are arguable.

What that changes:

- **The thresholds below are unchanged.** They were written and committed before the stock model was run, and changing them after seeing its result would be moving the bar. The stock baseline met every one of them in its single run of each kind. It still has to meet them over three repeats, like every candidate.
- **There is little room above the baseline on this task set.** A model can only beat 18 of 20 by disagreeing with both the stock model and Claude on t13 or t19. So a higher score is not the goal. The useful questions are now:
  1. Does the baseline stay at this level across repeats? (Step 3 repeats it first.)
  2. Which smaller or faster models also meet the bar? That is what lets a recommendation cover machines with less than 16 GB of VRAM.
  3. Is any model more stable across repeats than the baseline?
- **The batches are reordered.** Smaller models move to the front. The larger candidates are unlikely to show a gain on this task set and are a bigger download, so they move to a later batch.
- **Telling strong models apart needs harder tasks.** Long contracts, more clause types or more tasks would be needed. That is outside this plan.

## The laptop

Windows 11, NVIDIA RTX 5080 Laptop GPU with 16 GB of VRAM, 32 GB of system RAM, Ollama 0.40.21. A model whose download is under about 13 GB should fit in VRAM with the 16,384 token context window this benchmark uses. A larger model still runs, but Ollama puts part of it in system RAM, and it is slower. Mixture of experts models (tags with `a3b` or `a4b` in the name, meaning only a few billion parameters are active for each token) usually cope with that much better than dense models of the same download size.

## Candidates

Names, tags, sizes and context windows below were read from the Ollama library pages (https://ollama.com/library and each model's `/tags` page) on **2026-12-07**. They were not taken from memory. Sizes are download sizes for the default tag named, as the library shows them. They can change when a model page is updated, so check again just before downloading.

Already installed, no download needed: `gpt-oss:20b` (14 GB, 128K context). This is the baseline.

### First batch: smaller models (recommended for approval)

| # | Ollama tag | Download | Context (library) | Fits in 16 GB VRAM? | Reasoning ("thinking") |
|---|---|---|---|---|---|
| 1 | `qwen3.5:9b` | 6.6 GB | 256K | Yes | Yes |
| 2 | `gemma4:12b` | 7.7 to 8.0 GB | 256K | Yes | Yes |
| 3 | `phi4:14b` | 9.1 GB | 16K | Yes | No |
| 4 | `granite4.1:8b` | 5.3 GB | 128K | Yes | No |

First batch total: about 29 GB of downloads.

Why each one:

1. **`qwen3.5:9b`.** A current general model from a different family (Alibaba's Qwen) and small enough to run fast. If a 9B model matches the 20B baseline on these tasks, that is a useful finding for anyone with a smaller GPU.
2. **`gemma4:12b`.** A current general model from another family (Google's Gemma), sized to fit comfortably in VRAM. A second independent family makes it less likely that the result is one family's habit.
3. **`phi4:14b`.** It has no separate reasoning phase. Every no-answer failure seen so far came from the earlier modified model looping in its reasoning, so a model with no reasoning phase shows whether that risk can be avoided at this size. Its context window is 16K, the same size the benchmark asks for, and the longest prompt in the task set was about 6,100 tokens on the baseline model's counting, so it should fit. A different tokenizer may count somewhat more, which the harness will report as an error if it does not fit.
4. **`granite4.1:8b`.** IBM's business-oriented model, the smallest candidate, also without a reasoning phase. Moved up from the later batch because the question is now which small models meet the bar, not which large one beats the baseline.

### Second batch: larger models (only if the first batch or the baseline repeats suggest it is worth it)

| # | Ollama tag | Download | Context (library) | Fits in 16 GB VRAM? | Reasoning ("thinking") |
|---|---|---|---|---|---|
| 5 | `mistral-small3.2:24b` | 15 GB | 128K | Close to the limit, may spill a little into system RAM | No |
| 6 | `gemma4:26b` (mixture of experts, `26b-a4b`) | 16 to 19 GB | 256K | No, partly in system RAM | Yes |

Second batch total: about 31 to 34 GB.

5. **`mistral-small3.2:24b`.** The largest dense model that roughly fits this GPU, from a third family (Mistral), without a reasoning phase. Worth running if the baseline turns out unstable across repeats, as a different model of similar size.
6. **`gemma4:26b`.** A mixture of experts model, so it should run at a usable speed even though it does not fit fully in VRAM. Worth running only if `gemma4:12b` falls short, to see whether the bigger model of the same family closes the gap.

### Third batch: only on a specific reason

| # | Ollama tag | Download | Context (library) | Why it is last |
|---|---|---|---|---|
| 7 | `qwen3.6:35b` (mixture of experts, `35b-a3b`) | 23 GB | 256K | Large download and partly in system RAM. Worth it only if `qwen3.5:9b` falls short in a way a bigger model might fix. |
| 8 | `qwen3.8:27b` | 18 GB | 256K | Dense, so it will be slow once part of it is in system RAM. Added to the library only days before this check. |

Third batch total: about 41 GB.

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
ollama pull granite4.1:8b
```

Approving some and not others is fine. The plan works with any subset. The baseline repeats in step 3 need no download and can run before any approval.

## Step 2: harness change before any candidate run

The harness today keeps one result per provider and run kind, so a new model or a repeat would overwrite the published results. Before any candidate or baseline repeat is run, one small change is written, tested and committed, in the same way the default temperature option was:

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
3. **Three repeats of each run.** The discarded attempts in the README showed that the earlier modified model, with the same seed at temperature 0, changed its output on four of 20 tasks from one run to the next (between a wrong answer and no answer). One run cannot tell a real difference from that kind of noise. Three repeats is the least that shows whether a model's result is stable, and it keeps the time reasonable. The baseline already has one run of each kind, so it gets two more of each, and **those baseline repeats run first**, because every comparison depends on them.
4. Time budget: the stock baseline took under 3 minutes per run of 20 tasks. The earlier modified model took 8 to 60 minutes, mostly because of reasoning loops. Candidates should fall somewhere in that range, slower for the models that do not fit in VRAM. Even at the slow end, six runs per model is a few hours, run in the background on mains power.
5. Default temperature: not repeated for every candidate. If a model loops in its reasoning at temperature 0 (no-answer failures), one extra run of each kind at its default temperature is made and reported separately, as the README does for the baseline.

Every run that finishes is reported, including bad ones. A run is only thrown away for a stated reason that has nothing to do with its score (power loss, the laptop sleeping, a crash of Ollama), and the reason is written down.

## What "works" means

These measures and thresholds are fixed here, before any candidate run. If the owner wants to change them, that happens before the runs, not after. They were committed before the stock baseline was run and have not been changed since. In its single run of each kind the baseline met all of them (12 of 13, 6 of 7, no unanswered task, no unsupported claim, median 3.3 seconds), so they are reachable for a model of this size on this laptop. The baseline still has to meet them over three repeats.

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

A model that meets every threshold "works on this task set". A model that misses only the speed threshold is reported as accurate but slow. Ranking among models that work is by worst-repeat Run 2 supported count, then median seconds per task. Because the baseline is already near the top of what this task set can show, a one task difference in supported count between two working models is reported but not treated as a real difference. Among models within one task of each other, the recommendation names all of them and adds download size, so a reader can pick the one that fits their machine.

## How a recommendation would be worded

If one or more models work:

> On 20 short commercial contracts from CUAD, run three times each on a laptop with a 16 GB GPU, these local models met every bar: `<models, with download sizes>`. In its worst run each found at least `<a>` of 13 clauses that were in the contract, correctly said "not present" on at least `<b>` of 7 that were not, and every quote it gave was found word for word in the contract. On this task set they cannot be told apart from each other or from Claude, so choose by what fits your machine: `<smallest working model>` is the smallest. This is a small test on short contracts. Use any of them for first-pass review with a person checking every quoted passage, not as a replacement for reading the contract.

If none works:

> None of the `<n>` local models tried met the bar on this task set. The best, `<model>`, found `<a>` of 13 clauses that were present but wrongly reported a clause on `<c>` of 7 contracts that had none. On this evidence a local model of this size should not be relied on to say that a clause is absent.

Either way the recommendation links to the generated comparison table and to the raw outputs, names the models tried and the ones not tried, and repeats the limits from the README (20 tasks, short contracts only, CUAD labels taken as the truth, public contracts a model may have seen in training).

## What this plan does not cover

- Long contracts. All 20 tasks are under 30,000 characters. A model that works here may not work on a 100 page agreement.
- Other clause types. Only the five clause types in the README are tested.
- Claude. The Claude half has been run once on `claude-opus-5-5` (see the README) and is used here only as a point of comparison. Rerunning it, or trying other Claude models, is a separate decision with its own cost.
- Telling apart models that all meet the bar. That needs a harder task set.
