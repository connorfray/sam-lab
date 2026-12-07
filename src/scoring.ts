// Scoring rule. It is described in the README and was fixed before any model
// output was looked at. Each task gets one answer string from the model and is
// marked correct or not. There is no partial credit.

import type { AnswerType } from "./types.ts";

export const NOT_PRESENT = "NOT_PRESENT";

export interface Verdict {
  correct: boolean;
  reason: string;
}

/**
 * Pulls the "answer" field out of a model reply. The reply should be a JSON
 * object, but models often wrap it in prose or a code fence, so this takes the
 * first parseable {...} block that has a string "answer". Returns null when
 * there is none.
 */
export function extractAnswer(reply: string): string | null {
  const object = extractReplyObject(reply);
  return object ? (object.answer as string).trim() : null;
}

/** The whole JSON object that extractAnswer reads its answer from, or null. */
export function extractReplyObject(reply: string): Record<string, unknown> | null {
  for (let start = reply.indexOf("{"); start !== -1; start = reply.indexOf("{", start + 1)) {
    let depth = 0;
    let inString = false;
    for (let i = start; i < reply.length; i++) {
      const ch = reply[i];
      if (inString) {
        if (ch === "\\") i++;
        else if (ch === '"') inString = false;
        continue;
      }
      if (ch === '"') inString = true;
      else if (ch === "{") depth++;
      else if (ch === "}") {
        depth--;
        if (depth === 0) {
          try {
            const parsed: unknown = JSON.parse(reply.slice(start, i + 1));
            if (parsed !== null && typeof parsed === "object" && "answer" in parsed) {
              const answer = (parsed as { answer: unknown }).answer;
              if (typeof answer === "string") return parsed as Record<string, unknown>;
            }
          } catch {
            // Not valid JSON from this brace. Try the next one.
          }
          break;
        }
      }
    }
  }
  return null;
}

export function isNotPresent(answer: string): boolean {
  const a = answer.toLowerCase().replace(/[^a-z]/g, "");
  return a === "notpresent" || a === "none" || a === "na" || a === "";
}

const WORD_NUMBERS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8,
  nine: 9, ten: 10, eleven: 11, twelve: 12, thirty: 30, sixty: 60, ninety: 90,
};

export interface Duration {
  amount: number;
  unit: "days" | "months";
}

/**
 * Reads the first "<number> <unit>" in a string. Years become months (x12) and
 * weeks become days (x7). Days and months are never converted into each other,
 * so "30 days" does not equal "1 month".
 */
export function parseDuration(text: string): Duration | null {
  const t = text.toLowerCase().replace(/\b(calendar|business|consecutive)\s+/g, "");
  // Digits first: "60 days", "60) days", "three (3) years".
  const digits = /(\d+)\s*\)?[\s-]*(day|week|month|year)s?\b/.exec(t);
  if (digits) return toDuration(Number(digits[1]), digits[2]!);
  // Then a spelled-out number: "twelve months".
  const words = /\b([a-z]+)[\s-]+(day|week|month|year)s?\b/.exec(t);
  if (!words) return null;
  const amount = WORD_NUMBERS[words[1]!];
  return amount === undefined ? null : toDuration(amount, words[2]!);
}

function toDuration(amount: number, unit: string): Duration {
  if (unit === "year") return { amount: amount * 12, unit: "months" };
  if (unit === "week") return { amount: amount * 7, unit: "days" };
  return { amount, unit: unit === "month" ? "months" : "days" };
}

/**
 * Normalises a place name: lower case, no punctuation, no leading "the",
 * "state of", "commonwealth of" or "province of", and only the part before the
 * first comma ("Ontario, Canada" becomes "ontario").
 */
export function normaliseJurisdiction(text: string): string {
  return text
    .split(",")[0]!
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^((the )?(laws?|state|commonwealth|province) of )+(the )?/, "")
    .trim();
}

function parseYesNo(answer: string): boolean | null {
  const a = answer.toLowerCase().replace(/[^a-z]/g, "");
  if (a === "yes" || a === "true") return true;
  if (a === "no" || a === "false") return false;
  return null;
}

/**
 * Marks one answer. `expected` is the CUAD label, or null when CUAD says the
 * clause is not in the contract. `answer` is what extractAnswer returned.
 */
export function score(answerType: AnswerType, expected: string | null, answer: string | null): Verdict {
  if (answer === null) return { correct: false, reason: "no parseable JSON answer" };

  if (answerType === "yes_no") {
    const want = expected !== null && parseYesNo(expected) === true;
    const got = parseYesNo(answer);
    if (got === null) return { correct: false, reason: "answer is not Yes or No" };
    return got === want
      ? { correct: true, reason: "yes/no matches label" }
      : { correct: false, reason: `label is ${want ? "Yes" : "No"}` };
  }

  const saysAbsent = isNotPresent(answer);
  if (expected === null) {
    return saysAbsent
      ? { correct: true, reason: "correctly reported not present" }
      : { correct: false, reason: "label says not present, model gave a value" };
  }
  if (saysAbsent) return { correct: false, reason: "label has a value, model said not present" };

  if (answerType === "duration") {
    const want = parseDuration(expected);
    const got = parseDuration(answer);
    if (!want) return { correct: false, reason: "label is not a plain duration" };
    if (!got) return { correct: false, reason: "answer is not a duration" };
    return want.amount === got.amount && want.unit === got.unit
      ? { correct: true, reason: "duration matches label" }
      : { correct: false, reason: `label is ${expected}` };
  }

  return normaliseJurisdiction(expected) === normaliseJurisdiction(answer)
    ? { correct: true, reason: "jurisdiction matches label" }
    : { correct: false, reason: `label is ${expected}` };
}
