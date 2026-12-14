import { expect, test } from "bun:test"
import { runChecks } from "lib/index"
import { addedFileDiff, createMemorySource } from "./fixtures/memory-source"

const filePath = "tests/repro.test.ts"
const checkId = "tests/one-scenario-per-test"

function checkExample(code: string, diffText = addedFileDiff(filePath, code)) {
  return runChecks(
    createMemorySource({ files: { [filePath]: code }, diffText }),
    { checkIdPrefixes: [checkId] },
  )
}

test("warns at the second consecutive direct assertion on a different literal input", async () => {
  const { findings } = await checkExample(
    `test("formats units", () => {
      expect(formatUnit("1ns")).toBe(1)
      expect(formatUnit("2ns")).toBe(2)
    })`,
  )
  expect(findings).toEqual([
    expect.objectContaining({ checkId, level: "warn", filePath, line: 3 }),
  ])
})

test("allows multiple assertions about one outcome", async () => {
  const { findings } = await checkExample(
    `test("converts one time", () => {
      const result = parse("1ns")
      expect(result.value).toBe(1)
      expect(result.unit).toBe("ns")
    })`,
  )
  expect(findings).toEqual([])
})

test("leaves test.each untouched", async () => {
  const { findings } = await checkExample(
    `test.each(["ns", "ps"])("formats %s", (unit) => {
      expect(formatUnit("1ns")).toBe(1)
      expect(formatUnit("2ns")).toBe(2)
    })`,
  )
  expect(findings).toEqual([])
})

test("identical literal values with different spelling are one input", async () => {
  const { findings } = await checkExample(
    `test("checks both traits", () => {
      expect(convert('one', 1000)).toEqual(first)
      expect(convert("one", 1_000)).toEqual(second)
    })`,
  )
  expect(findings).toEqual([])
})

test("ignores an existing pair when only an unrelated line was added", async () => {
  const { findings } = await checkExample(
    [
      'test("formats units", () => {',
      '  expect(formatUnit("1ns")).toBe(1)',
      '  expect(formatUnit("2ns")).toBe(2)',
      "})",
      "const unrelated = 1",
    ].join("\n"),
    [
      `diff --git a/${filePath} b/${filePath}`,
      `--- a/${filePath}`,
      `+++ b/${filePath}`,
      "@@ -4 +4,2 @@",
      " })",
      "+const unrelated = 1",
    ].join("\n"),
  )
  expect(findings).toEqual([])
})

test("warns on consecutive Node strict comparisons of different literal inputs", async () => {
  const { findings } = await checkExample(
    `import assert from "node:assert/strict"
    test("formats units", () => {
      assert.equal(formatUnit("1ns"), 1)
      assert.equal(formatUnit("2ns"), 2)
    })`,
  )
  expect(findings).toEqual([
    expect.objectContaining({ checkId, level: "warn", filePath, line: 4 }),
  ])
})

test("allows Node strict assertions on different fields of one result", async () => {
  const { findings } = await checkExample(
    `import assert from "node:assert/strict"
    test("time", () => {
      const result = parse("1ns")
      assert.equal(result.value, 1)
      assert.equal(result.unit, "ns")
    })`,
  )
  expect(findings).toEqual([])
})

test("ignores an assertion import shadowed by a local receiver", async () => {
  const { findings } = await checkExample(
    `import assert from "node:assert/strict"
    test("custom comparisons", () => {
      const assert = makeComparator()
      assert.equal(parse(1), 1)
      assert.equal(parse(2), 2)
    })`,
  )
  expect(findings).toEqual([])
})
