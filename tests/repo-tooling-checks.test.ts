import { expect, test } from "bun:test"
import { runChecks } from "../lib"
import {
  addedFileDiff,
  createMemorySource,
  getCheckIds,
  plopRepoFiles,
} from "tests/fixtures/memory-source"

test("clean plop-style repo with handbook-compliant code has no findings", async () => {
  const code =
    "export function getTraceLength(params: { traceId: string }, ctx: { db: unknown }) {\n  return params.traceId.length\n}"
  const checkIds = await getCheckIds(
    createMemorySource({
      files: { ...plopRepoFiles, "lib/get-trace-length.ts": code },
      diffText: addedFileDiff("lib/get-trace-length.ts", code),
    }),
  )
  expect(checkIds).toEqual([])
})

test("flags pnpm, eslint and a non-bun test runner", async () => {
  const files = {
    "package.json": JSON.stringify({
      packageManager: "pnpm@9.0.0",
      scripts: { test: "vitest", lint: "eslint ." },
      devDependencies: { eslint: "^9", vitest: "^2" },
    }),
    "pnpm-lock.yaml": "",
    "tests/a.test.ts": "",
  }
  const checkIds = await getCheckIds(
    createMemorySource({ files, diffText: "" }),
  )
  expect(new Set(checkIds)).toEqual(
    new Set([
      "tooling/bun-only",
      "tooling/bun-test",
      "tooling/biome",
      "tooling/ci",
    ]),
  )
})

test("plop's own release workflow (setup-node + npm install -g pver) is not flagged", async () => {
  const files = {
    ...plopRepoFiles,
    ".github/workflows/bun-pver-release.yml":
      "# Created using @tscircuit/plop (npm install -g @tscircuit/plop)\n- uses: actions/setup-node@v4\n- run: npm install -g pver",
  }
  expect(
    await getCheckIds(createMemorySource({ files, diffText: "" })),
  ).toEqual([])
})

test("commented-out bun test, typecheck, and format:check commands do not satisfy CI checks", async () => {
  const files = {
    ...plopRepoFiles,
    "tests/a.test.ts":
      "import { test } from 'bun:test'\ntest('ok', () => {})\n",
    ".github/workflows/bun-test.yml":
      "name: Test\non: [push]\njobs:\n  test:\n    steps:\n      - run: echo skipped # bun test\n      # - run: bun test\n",
    ".github/workflows/bun-typecheck.yml":
      "name: Typecheck\non: [push]\njobs:\n  tc:\n    steps:\n      # - run: bunx tsc --noEmit\n",
    ".github/workflows/bun-formatcheck.yml":
      "name: Format\non: [push]\njobs:\n  fmt:\n    steps:\n      # - run: bun run format:check\n",
  }
  const report = await runChecks(createMemorySource({ files, diffText: "" }), {
    checkIdPrefixes: ["tooling/ci"],
  })
  expect(report.findings.map((finding) => finding.message)).toEqual([
    "pre-existing: no workflow runs `bun test`: add plop's bun-test.yml so tests run in CI",
    "pre-existing: no workflow matching plop's bun-typecheck.yml",
    "pre-existing: no workflow matching plop's bun-formatcheck.yml",
  ])
})
