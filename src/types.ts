export type Category =
  | "renewal_term"
  | "notice_to_terminate_renewal"
  | "governing_law"
  | "cap_on_liability"
  | "termination_for_convenience";

export type AnswerType = "duration" | "jurisdiction" | "yes_no";

/** One extraction task: a whole contract plus one question with a CUAD label. */
export interface Task {
  id: string;
  category: Category;
  answerType: AnswerType;
  /** CUAD contract title. */
  contract: string;
  /** The CUAD human-input answer, normalised only by trimming. Null means "not present". */
  expected: string | null;
  /** CUAD-highlighted clause text for a human reader. Never shown to a model. */
  evidence: string[];
  /** Full contract text as distributed in CUAD. This is untrusted data. */
  text: string;
}

export interface Completion {
  text: string;
  inputTokens: number;
  outputTokens: number;
  /** Anything provider specific worth keeping in the raw file. */
  raw: unknown;
}

export interface Provider {
  /** Short key used on the command line and in results, e.g. "local". */
  id: string;
  model: string;
  /** Free text: where the model ran. */
  hardware: string;
  /** Returns a reason string when the provider cannot run, otherwise null. */
  unavailableReason(): string | null;
  /** Optional untimed call so model load time stays out of the task timings. */
  warmUp?(): Promise<void>;
  complete(system: string, user: string): Promise<Completion>;
  /** Dollar cost of one call, or null when no price is known. */
  cost(inputTokens: number, outputTokens: number): number | null;
}

export interface TaskResult {
  taskId: string;
  category: Category;
  expected: string | null;
  answer: string | null;
  correct: boolean;
  reason: string;
  seconds: number;
  inputTokens: number;
  outputTokens: number;
  costUsd: number | null;
  error?: string;
  // Run 2 (answer with evidence) only.
  quote?: string | null;
  quoteStatus?: "found" | "not_found" | "missing" | "not_needed" | "no_answer";
  supported?: boolean;
  unsupportedClaim?: boolean;
}

export interface ProviderRun {
  provider: string;
  model: string;
  hardware: string;
  startedAt: string;
  finishedAt: string;
  settings: Record<string, unknown>;
  tasks: TaskResult[];
}

export interface ResultsFile {
  taskCount: number;
  runs: Record<string, ProviderRun>;
}
