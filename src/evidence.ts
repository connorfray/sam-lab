// Run 2 rule: answer with evidence. It is described in the README and was
// committed before any Run 2 output existed. The Run 1 rule in scoring.ts
// still decides whether an answer is correct. This file only adds the check
// on the quote the model gives as evidence.

import { extractReplyObject, isNotPresent } from "./scoring.ts";
import type { AnswerType } from "./types.ts";

/** What the prompt tells the model to put in "quote" when no clause exists. */
export const NO_CLAUSE = "NO_CLAUSE";

/**
 * found       the quote is in the contract text
 * not_found   a quote was given but it is not in the contract text
 * missing     the answer makes a claim but gives no quote
 * not_needed  the answer says no clause is present, so no quote is required
 * no_answer   there was no parseable answer at all
 */
export type QuoteStatus = "found" | "not_found" | "missing" | "not_needed" | "no_answer";

export interface EvidenceVerdict {
  quoteStatus: QuoteStatus;
  /** Correct under the Run 1 rule and backed by a quote that is in the text (or no quote needed). */
  supported: boolean;
  /** A claim made with a quote that is not in the text, or with no quote. */
  unsupportedClaim: boolean;
}

/** The "quote" string from the same JSON object extractAnswer reads, or null. */
export function extractQuote(reply: string): string | null {
  const quote = extractReplyObject(reply)?.quote;
  return typeof quote === "string" ? quote : null;
}

/** Lower case, every run of whitespace becomes one space, ends trimmed. Nothing else changes. */
export function normaliseForQuote(text: string): string {
  return text.toLowerCase().replace(/\s+/g, " ").trim();
}

/** True when the model gave no usable quote: nothing, blank, or the no-clause marker. */
export function isNoQuote(quote: string | null): boolean {
  if (quote === null) return true;
  const q = normaliseForQuote(quote);
  return q === "" || q === NO_CLAUSE.toLowerCase();
}

/** True when the quote appears in the text as one unbroken passage, ignoring case and whitespace differences. */
export function quoteInText(quote: string, text: string): boolean {
  const q = normaliseForQuote(quote);
  return q !== "" && normaliseForQuote(text).includes(q);
}

/**
 * True when the answer says the clause is not in the contract: NOT_PRESENT for
 * the value questions, "No" for the yes or no questions.
 */
export function saysNoClause(answerType: AnswerType, answer: string): boolean {
  if (answerType === "yes_no") {
    const a = answer.toLowerCase().replace(/[^a-z]/g, "");
    return a === "no" || a === "false";
  }
  return isNotPresent(answer);
}

/**
 * Marks the evidence for one answer. `correct` is the Run 1 verdict for the
 * same answer. `text` is the contract text that was shown to the model.
 */
export function scoreEvidence(
  answerType: AnswerType,
  answer: string | null,
  quote: string | null,
  text: string,
  correct: boolean,
): EvidenceVerdict {
  if (answer === null) return { quoteStatus: "no_answer", supported: false, unsupportedClaim: false };
  if (saysNoClause(answerType, answer)) return { quoteStatus: "not_needed", supported: correct, unsupportedClaim: false };
  if (isNoQuote(quote)) return { quoteStatus: "missing", supported: false, unsupportedClaim: true };
  if (quoteInText(quote!, text)) return { quoteStatus: "found", supported: correct, unsupportedClaim: false };
  return { quoteStatus: "not_found", supported: false, unsupportedClaim: true };
}
