import { expect, test } from "bun:test"
import { runChecks } from "lib/index"
import { addedFileDiff, createMemorySource } from "./fixtures/memory-source"

test("warns on assertion loops and assertion helpers without blocking", async () => {
  const filePath = "tests/repro.test.ts"
  const content = [
    "function checkValue() { expect(read(3)).toBe(3) }",
    'test.failing("rejects typos", () => {',
    "  for (const typo of typos) {",
    "    expect(() => parse(typo)).toThrow()",
    "  }",
    "  values.forEach((value) => expect(read(value)).toBe(value))",
    "  checkValue()",
    "})",
  ].join("\n")
  const report = await runChecks(
    createMemorySource({
      files: { [filePath]: content },
      diffText: addedFileDiff(filePath, content),
    }),
    { checkIdPrefixes: ["tests/keep-tests-shallow"] },
  )
  expect(report.errorCount).toBe(0)
  expect(report.warnCount).toBe(3)
  expect(report.findings[0]?.line).toBe(1)
  expect(report.findings[1]?.line).toBe(3)
  expect(report.findings[2]?.line).toBe(6)
})

test("leaves direct assertions, setup, and named parameterized tests alone", async () => {
  const filePath = "tests/direct.spec.ts"
  const content = [
    "const makeInput = () => ({ value: 5 })",
    'test("reads values", () => {',
    "  for (const item of inputs) setup(item)",
    "  const formatted = inputs.map((item) => format(item))",
    "  expect(read(makeInput())).toBe(5)",
    '  expect(formatted).toEqual(["5"])',
    "})",
    'test.each([[2, 4]])("doubles %i", (n, expected) => {',
    "  expect(double(n)).toBe(expected)",
    "})",
  ].join("\n")
  const report = await runChecks(
    createMemorySource({
      files: { [filePath]: content },
      diffText: addedFileDiff(filePath, content),
    }),
    { checkIdPrefixes: ["tests/keep-tests-shallow"] },
  )
  expect(report.findings).toEqual([])
})

test("does not flag an untouched assertion loop", async () => {
  const filePath = "tests/old.test.ts"
  const content = [
    'test("old", () => {',
    "  for (const input of inputs) {",
    "    expect(read(input)).toBe(input)",
    "  }",
    "  expect(read(5)).toBe(5)",
    "})",
  ].join("\n")
  const report = await runChecks(
    createMemorySource({
      files: { [filePath]: content },
      diffText: [
        `diff --git a/${filePath} b/${filePath}`,
        `--- a/${filePath}`,
        `+++ b/${filePath}`,
        "@@ -4,2 +4,3 @@",
        "   }",
        "+  expect(read(5)).toBe(5)",
        " })",
      ].join("\n"),
    }),
    { checkIdPrefixes: ["tests/keep-tests-shallow"] },
  )
  expect(report.findings).toEqual([])
})

test("reports a loop over Node strict assertions", async () => {
  const filePath = "tests/ground.test.tsx"
  const content = `import assert from "node:assert/strict"
test("stitches", () => {
  for (const y of [2, -2]) {
    assert.equal(resolve(y), y < 0)
  }
})`
  const report = await runChecks(
    createMemorySource({
      files: { [filePath]: content },
      diffText: addedFileDiff(filePath, content),
    }),
    { checkIdPrefixes: ["tests/keep-tests-shallow"] },
  )
  expect(report.findings).toEqual([
    expect.objectContaining({
      checkId: "tests/keep-tests-shallow",
      level: "warn",
      line: 3,
    }),
  ])
})
