import { expect, test } from "bun:test"
import { getDeclaredDependencies } from "lib/checks/get-declared-dependencies"
import { getPathFromDiffGitLine } from "lib/utils/get-path-from-diff-git-line"
import { parseUnifiedDiff } from "lib/utils/parse-unified-diff"
import { unquoteGitPath } from "lib/utils/unquote-git-path"

test("unquoteGitPath preserves a single double-quote character", () => {
  expect(unquoteGitPath('"')).toBe('"')
})

test("unquoteGitPath preserves escaped non-ASCII characters without corruption", () => {
  expect(unquoteGitPath('"lib/\\é.ts"')).toBe("lib/é.ts")
})

test("unquoteGitPath preserves a trailing backslash without emitting a NUL byte", () => {
  expect(unquoteGitPath('"lib/trail\\"')).toBe("lib/trail\\")
})

test("getPathFromDiffGitLine parses quoted old path with unquoted new path", () => {
  expect(
    getPathFromDiffGitLine('diff --git "a/lib/caf\\303\\251.ts" b/lib/cafe.ts'),
  ).toBe("lib/cafe.ts")
})

test("parseUnifiedDiff retains binary rename from quoted path to unquoted path", () => {
  const diffText = [
    'diff --git "a/assets/caf\\303\\251.png" b/assets/cafe.png',
    "Binary files differ",
  ].join("\n")

  expect(parseUnifiedDiff(diffText)).toEqual([
    {
      filePath: "assets/cafe.png",
      status: "modified",
      addedLines: [],
      removedLines: [],
    },
  ])
})

test("getDeclaredDependencies ignores non-object dependency sections", () => {
  const dependencies = getDeclaredDependencies(
    JSON.stringify({
      dependencies: "1.0.0",
      devDependencies: ["bad"],
      peerDependencies: { react: "^19.0.0" },
    }),
  )

  expect(dependencies).toEqual(new Set(["react@^19.0.0"]))
})

test("getDeclaredDependencies returns null for primitive JSON roots", () => {
  expect(getDeclaredDependencies("123")).toBeNull()
})
