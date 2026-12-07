import assert from "node:assert/strict";
import { test } from "node:test";
import { extractQuote, isNoQuote, normaliseForQuote, quoteInText, saysNoClause, scoreEvidence } from "../src/evidence.ts";

const CONTRACT = [
  "12. TERM.  This Agreement shall remain in effect for three (3) years and shall",
  "renew automatically for successive   one (1) year terms unless either party gives",
  "ninety (90) days' written notice.",
  "",
  "13. GOVERNING LAW.\tThis Agreement is governed by the laws of the State of Nevada.",
].join("\n");

test("extractQuote reads the quote from the same object as the answer", () => {
  assert.equal(extractQuote('{"answer": "90 days", "quote": "ninety (90) days"}'), "ninety (90) days");
  assert.equal(extractQuote('Sure:\n```json\n{"answer": "Yes", "quote": "a {b} c"}\n```'), "a {b} c");
});

test("extractQuote returns null when there is no quote string", () => {
  assert.equal(extractQuote('{"answer": "Yes"}'), null);
  assert.equal(extractQuote('{"answer": "Yes", "quote": 7}'), null);
  assert.equal(extractQuote("no json here"), null);
});

test("normaliseForQuote only changes case and whitespace", () => {
  assert.equal(normaliseForQuote("  The\tSTATE \n of   Nevada. "), "the state of nevada.");
  assert.equal(normaliseForQuote("non breaking"), "non breaking");
  assert.equal(normaliseForQuote("days' notice"), "days' notice");
});

test("quoteInText finds an exact passage", () => {
  assert.equal(quoteInText("governed by the laws of the State of Nevada", CONTRACT), true);
});

test("quoteInText ignores case and whitespace differences, including line breaks", () => {
  assert.equal(quoteInText("three (3) years and shall renew automatically for successive one (1) year terms", CONTRACT), true);
  assert.equal(quoteInText("GOVERNING LAW. this agreement IS governed", CONTRACT), true);
});

test("quoteInText rejects a paraphrase", () => {
  assert.equal(quoteInText("renews automatically for one year terms", CONTRACT), false);
  assert.equal(quoteInText("governed by Nevada law", CONTRACT), false);
});

test("quoteInText rejects changed punctuation and joined passages", () => {
  assert.equal(quoteInText("ninety (90) days written notice", CONTRACT), false);
  assert.equal(quoteInText("three (3) years ... ninety (90) days' written notice", CONTRACT), false);
  assert.equal(quoteInText("three (3) years ninety (90) days' written notice", CONTRACT), false);
});

test("quoteInText rejects an empty quote", () => {
  assert.equal(quoteInText("", CONTRACT), false);
  assert.equal(quoteInText("  \n ", CONTRACT), false);
});

test("isNoQuote treats null, blank and the no-clause marker as no quote", () => {
  assert.equal(isNoQuote(null), true);
  assert.equal(isNoQuote(" "), true);
  assert.equal(isNoQuote("NO_CLAUSE"), true);
  assert.equal(isNoQuote("no_clause "), true);
  assert.equal(isNoQuote("ninety (90) days"), false);
});

test("saysNoClause: NOT_PRESENT for value questions, No for yes or no questions", () => {
  assert.equal(saysNoClause("duration", "NOT_PRESENT"), true);
  assert.equal(saysNoClause("jurisdiction", "none"), true);
  assert.equal(saysNoClause("duration", "90 days"), false);
  assert.equal(saysNoClause("yes_no", "No"), true);
  assert.equal(saysNoClause("yes_no", "Yes"), false);
  assert.equal(saysNoClause("jurisdiction", "No"), false);
});

test("a correct answer with a quote that is in the text is supported", () => {
  assert.deepEqual(scoreEvidence("jurisdiction", "Nevada", "laws of the State of Nevada", CONTRACT, true), {
    quoteStatus: "found", supported: true, unsupportedClaim: false,
  });
});

test("a correct answer with a quote that is not in the text is correct but not supported", () => {
  assert.deepEqual(scoreEvidence("jurisdiction", "Nevada", "governed by Nevada law", CONTRACT, true), {
    quoteStatus: "not_found", supported: false, unsupportedClaim: true,
  });
});

test("a claim with no quote is an unsupported claim", () => {
  for (const quote of [null, "", "NO_CLAUSE"]) {
    assert.deepEqual(scoreEvidence("yes_no", "Yes", quote, CONTRACT, true), {
      quoteStatus: "missing", supported: false, unsupportedClaim: true,
    });
  }
});

test("a wrong answer is never supported, even with a real quote", () => {
  assert.deepEqual(scoreEvidence("duration", "3 years", "three (3) years", CONTRACT, false), {
    quoteStatus: "found", supported: false, unsupportedClaim: false,
  });
});

test("a not-present answer needs no quote and is supported only when correct", () => {
  assert.deepEqual(scoreEvidence("duration", "NOT_PRESENT", "NO_CLAUSE", CONTRACT, true), {
    quoteStatus: "not_needed", supported: true, unsupportedClaim: false,
  });
  assert.deepEqual(scoreEvidence("yes_no", "No", null, CONTRACT, true), {
    quoteStatus: "not_needed", supported: true, unsupportedClaim: false,
  });
  assert.deepEqual(scoreEvidence("jurisdiction", "NOT_PRESENT", "", CONTRACT, false), {
    quoteStatus: "not_needed", supported: false, unsupportedClaim: false,
  });
});

test("no parseable answer is neither supported nor an unsupported claim", () => {
  assert.deepEqual(scoreEvidence("duration", null, null, CONTRACT, false), {
    quoteStatus: "no_answer", supported: false, unsupportedClaim: false,
  });
});
