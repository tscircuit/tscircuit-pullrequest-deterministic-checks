import { expect, test } from "bun:test"
import { runChecks } from "lib/index"
import { installFakeGh } from "./fixtures/fake-gh"
import { createMemorySource } from "./fixtures/memory-source"

test("CLI fails a Props PR targeting an open parent PR", async () => {
  installFakeGh([
    {
      argsInclude: ["pr view 900", "--repo tscircuit/props", "baseRefName"],
      stdout: JSON.stringify({
        url: "https://github.com/tscircuit/props/pull/900",
        number: 900,
        title: "",
        body: "",
        author: { login: "author" },
        baseRefName: "feature/parent",
        baseRefOid: "base900",
        headRefOid: "head900",
        comments: [],
      }),
    },
    { argsInclude: ["compare/base900...head900"], stdout: "" },
    {
      argsInclude: ["git/trees/head900"],
      stdout: JSON.stringify({ tree: [] }),
    },
    {
      argsInclude: [
        "repos/tscircuit/props/pulls",
        "state=open",
        "head=tscircuit:feature/parent",
      ],
      stdout:
        "https://github.com/tscircuit/props/pull/899\ttscircuit/props\tfeature/parent\n",
    },
  ])
  const result = Bun.spawnSync(
    [
      process.execPath,
      "lib/cli/check.ts",
      "--pr",
      "tscircuit/props#900",
      "--checks",
      "pr/no-stacked-pr",
    ],
    { env: process.env },
  )
  expect(result.stderr.toString()).toBe("")
  expect(result.exitCode).toBe(1)
  expect(result.stdout.toString()).toContain("[pr/no-stacked-pr]")
  expect(result.stdout.toString()).toContain(
    "https://github.com/tscircuit/props/pull/899",
  )
})

test("also blocks Circuit JSON PRs with an open parent", async () => {
  installFakeGh([
    {
      argsInclude: [
        "repos/tscircuit/circuit-json/pulls",
        "state=open",
        "head=tscircuit:feature/parent",
      ],
      stdout:
        "https://github.com/tscircuit/circuit-json/pull/99\ttscircuit/circuit-json\tfeature/parent\n",
    },
  ])
  const report = await runChecks(
    createMemorySource({
      files: {},
      diffText: "",
      pr: {
        repoFullName: "tscircuit/circuit-json",
        baseRefName: "feature/parent",
      },
    }),
    { checkIdPrefixes: ["pr/no-stacked-pr"] },
  )
  expect(report.errorCount).toBe(1)
})

test("ignores ordinary branches and same-named heads in another repository", async () => {
  installFakeGh([
    {
      argsInclude: [
        "repos/tscircuit/props/pulls",
        "state=open",
        "head=tscircuit:release/next",
      ],
      stdout:
        "https://github.com/tscircuit/props/pull/990\ttscircuit/props-fork\trelease/next\n",
    },
  ])
  const report = await runChecks(
    createMemorySource({
      files: {},
      diffText: "",
      pr: { repoFullName: "tscircuit/props", baseRefName: "release/next" },
    }),
    { checkIdPrefixes: ["pr/no-stacked-pr"] },
  )
  expect(report.findings).toEqual([])
})

test("does not look up parent PRs for main or for other repositories", async () => {
  installFakeGh([])
  const direct = await runChecks(
    createMemorySource({
      files: {},
      diffText: "",
      pr: { repoFullName: "tscircuit/props", baseRefName: "main" },
    }),
    { checkIdPrefixes: ["pr/no-stacked-pr"] },
  )
  expect(direct.findings).toEqual([])
  const outside = await runChecks(
    createMemorySource({
      files: {},
      diffText: "",
      pr: { repoFullName: "tscircuit/core", baseRefName: "feature/parent" },
    }),
    { checkIdPrefixes: ["pr/no-stacked-pr"] },
  )
  expect(outside.findings).toEqual([])
})
