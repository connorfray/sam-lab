import assert from "node:assert/strict";
import { test } from "node:test";
import { extractAnswer, isNotPresent, normaliseJurisdiction, parseDuration, score } from "../src/scoring.ts";

test("extractAnswer reads a bare JSON object", () => {
  assert.equal(extractAnswer('{"answer": "90 days", "quote": "ninety (90) days"}'), "90 days");
});

test("extractAnswer reads JSON inside a code fence or prose", () => {
  assert.equal(extractAnswer('Here you go:\n```json\n{"answer": "Yes", "quote": ""}\n```'), "Yes");
  assert.equal(extractAnswer('Using set {a, b} I get {"answer":"Texas","quote":"laws of {the} State"} ok'), "Texas");
});

test("extractAnswer handles braces and escaped quotes inside strings", () => {
  assert.equal(extractAnswer('{"quote": "he said \\"}\\" once", "answer": "No"}'), "No");
});

test("extractAnswer returns null when there is no usable answer", () => {
  assert.equal(extractAnswer("The answer is 90 days."), null);
  assert.equal(extractAnswer('{"answer": 90}'), null);
  assert.equal(extractAnswer('{"answer": "cut off'), null);
  assert.equal(extractAnswer(""), null);
});

test("isNotPresent accepts the sentinel and close variants only", () => {
  for (const s of ["NOT_PRESENT", "not present", "Not Present.", "none", "N/A", ""]) assert.equal(isNotPresent(s), true, s);
  for (const s of ["No", "90 days", "not stated in Texas"]) assert.equal(isNotPresent(s), false, s);
});

test("parseDuration reads digits, brackets and spelled-out numbers", () => {
  assert.deepEqual(parseDuration("90 days"), { amount: 90, unit: "days" });
  assert.deepEqual(parseDuration("successive 1 year"), { amount: 12, unit: "months" });
  assert.deepEqual(parseDuration("three (3) years"), { amount: 36, unit: "months" });
  assert.deepEqual(parseDuration("twelve months"), { amount: 12, unit: "months" });
  assert.deepEqual(parseDuration("60) days"), { amount: 60, unit: "days" });
  assert.deepEqual(parseDuration("6 weeks"), { amount: 42, unit: "days" });
  assert.deepEqual(parseDuration("30 calendar days"), { amount: 30, unit: "days" });
  assert.deepEqual(parseDuration("one-year"), { amount: 12, unit: "months" });
  assert.equal(parseDuration("perpetual"), null);
  assert.equal(parseDuration("several months"), null);
});

test("duration: same length in other words is correct", () => {
  assert.equal(score("duration", "successive 1 year", "12 months").correct, true);
  assert.equal(score("duration", "successive 1 year", "one (1) year").correct, true);
  assert.equal(score("duration", "90 days", "90 days prior written notice").correct, true);
});

test("duration: different length or unit family is wrong", () => {
  assert.equal(score("duration", "90 days", "60 days").correct, false);
  assert.equal(score("duration", "30 days", "1 month").correct, false);
  assert.equal(score("duration", "90 days", "3 months").correct, false);
  assert.equal(score("duration", "successive 1 year", "automatically renews").correct, false);
});

test("not present: only the sentinel is correct when the label is empty", () => {
  assert.equal(score("duration", null, "NOT_PRESENT").correct, true);
  assert.equal(score("jurisdiction", null, "not present").correct, true);
  assert.equal(score("duration", null, "1 year").correct, false);
  assert.equal(score("jurisdiction", null, "Delaware").correct, false);
});

test("a value label with a not-present answer is wrong", () => {
  assert.equal(score("duration", "90 days", "NOT_PRESENT").correct, false);
  assert.equal(score("jurisdiction", "Nevada", "NOT_PRESENT").correct, false);
});

test("jurisdiction: name match ignores case, punctuation and common prefixes", () => {
  assert.equal(normaliseJurisdiction("the State of New York"), "new york");
  assert.equal(normaliseJurisdiction("Laws of the Province of Ontario"), "ontario");
  assert.equal(score("jurisdiction", "Nevada", "State of Nevada").correct, true);
  assert.equal(score("jurisdiction", "Ontario, Canada", "Ontario").correct, true);
  assert.equal(score("jurisdiction", "Ontario, Canada", "Province of Ontario, Canada").correct, true);
  assert.equal(score("jurisdiction", "New York", "new york, USA").correct, true);
});

test("jurisdiction: a different or wider place is wrong", () => {
  assert.equal(score("jurisdiction", "Nevada", "Delaware").correct, false);
  assert.equal(score("jurisdiction", "Ontario, Canada", "Canada").correct, false);
  assert.equal(score("jurisdiction", "England", "England and Wales").correct, false);
});

test("yes/no: must match the label exactly", () => {
  assert.equal(score("yes_no", "Yes", "Yes").correct, true);
  assert.equal(score("yes_no", "Yes", "yes.").correct, true);
  assert.equal(score("yes_no", "No", "No").correct, true);
  assert.equal(score("yes_no", "Yes", "No").correct, false);
  assert.equal(score("yes_no", "No", "Yes").correct, false);
  assert.equal(score("yes_no", "No", "NOT_PRESENT").correct, false);
  assert.equal(score("yes_no", "Yes", "Probably").correct, false);
});

test("no parseable answer is always wrong", () => {
  assert.equal(score("yes_no", "No", null).correct, false);
  assert.equal(score("duration", null, null).correct, false);
});
