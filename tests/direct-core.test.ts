import { packageJsonDiff } from "./package-json-diff"
import { expect, test } from "bun:test"
import { runChecks } from "lib/index"
import {
  addedFileDiff,
  createMemorySource,
  plopRepoFiles,
} from "tests/fixtures/memory-source"

const dual = {
  dependencies: { tscircuit: "^1.0.0" },
  devDependencies: { "@tscircuit/core": "2.0.0" },
}

async function coreFindings(
  head: object,
  { base, repoFullName }: { base?: object; repoFullName?: string } = {},
) {
  const manifest = JSON.stringify(head, null, 2)
  const diffText = base
    ? packageJsonDiff({
        removedLines: JSON.stringify(base, null, 2).split("\n").slice(1),
        addedLines: manifest.split("\n").slice(1),
      })
    : ""
  const source = createMemorySource({
    files: { ...plopRepoFiles, "package.json": manifest },
    diffText,
    repoFullName,
  })
  return (
    await runChecks(source, {
      checkIdPrefixes: ["deps/no-direct-core", "imports/use-tscircuit-package"],
    })
  ).findings
}

test("adding direct core reports the repo and both declarations", async () => {
  const findings = await coreFindings(dual, {
    base: { dependencies: dual.dependencies },
  })
  expect(findings).toHaveLength(1)
  expect(findings[0]?.level).toBe("error")
  expect(findings[0]?.message).toContain("tscircuit/example")
  expect(findings[0]?.message).toContain('dependencies."tscircuit": "^1.0.0"')
  expect(findings[0]?.message).toContain(
    'devDependencies."@tscircuit/core": "2.0.0"',
  )
})

test("bumping core is an error", async () => {
  const base = { ...dual, devDependencies: { "@tscircuit/core": "1.0.0" } }
  expect(await coreFindings(dual, { base })).toMatchObject([{ level: "error" }])
})

test("moving a peer to a direct dependency is an error", async () => {
  const base = {
    dependencies: dual.dependencies,
    peerDependencies: dual.devDependencies,
  }
  expect(await coreFindings(dual, { base })).toMatchObject([{ level: "error" }])
})

test("unchanged dual declarations warn", async () => {
  expect(await coreFindings(dual)).toMatchObject([{ level: "warn" }])
})

test("updating only tscircuit leaves the existing warning", async () => {
  const base = { ...dual, dependencies: { tscircuit: "0.9.0" } }
  expect(await coreFindings(dual, { base })).toMatchObject([{ level: "warn" }])
})

test("core-only bumps and indirect tscircuit declarations are allowed", async () => {
  const base = { dependencies: { "@tscircuit/core": "1.0.0" } }
  const head = { dependencies: dual.devDependencies }
  expect(await coreFindings(head, { base })).toEqual([])
  expect(
    await coreFindings(
      { ...head, peerDependencies: dual.dependencies },
      { base },
    ),
  ).toEqual([])
  expect(await coreFindings(dual, { repoFullName: "other/example" })).toEqual(
    [],
  )
})

test("check each new workspace manifest independently", async () => {
  const path = "packages/example/package.json"
  const text = JSON.stringify({
    dependencies: dual.devDependencies,
    devDependencies: dual.dependencies,
  })
  const source = createMemorySource({
    files: { ...plopRepoFiles, [path]: text },
    diffText: addedFileDiff(path, text),
  })
  const { findings } = await runChecks(source, {
    checkIdPrefixes: ["deps/no-direct-core"],
  })
  expect(findings).toMatchObject([{ filePath: path, level: "error" }])
})
