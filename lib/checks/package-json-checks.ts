import { previousManifest } from "./previous-manifest"
import type { Check, Finding } from "../types"

const MAX_CHANGED_PACKAGE_JSON_LINES = 1

const packageJsonPath = /(^|\/)package\.json$/

const packageJsonOneLine: Check = {
  checkId: "deps/package-json-one-line",
  group: "diff",
  async run(ctx) {
    const findings: Finding[] = []
    for (const changedFile of ctx.changedFiles) {
      // a brand-new package.json (bootstrapping a repo) has to add many lines
      if (
        !packageJsonPath.test(changedFile.filePath) ||
        changedFile.status === "added"
      ) {
        continue
      }
      // A version bump replaces one line and counts as one change.
      const changedLineCount = Math.max(
        changedFile.addedLines.filter(({ text }) => text.trim()).length,
        changedFile.removedLines.filter((line) => line.trim()).length,
      )
      if (changedLineCount <= MAX_CHANGED_PACKAGE_JSON_LINES) continue
      findings.push({
        checkId: this.checkId,
        level: "error",
        filePath: changedFile.filePath,
        line: changedFile.addedLines[0]?.line,
        message: `${changedLineCount} changed lines; a PR may change at most ${MAX_CHANGED_PACKAGE_JSON_LINES} line in package.json, so split the other changes into their own PRs`,
        why: 'Shibo: "there is redundant change in this pr … why did you bump circuit-json when you don\'t need to … this adds noise"',
      })
    }
    return findings
  },
}

function directDeclarations(text: string, name: string) {
  try {
    const manifest = JSON.parse(text)
    return ["dependencies", "devDependencies"].flatMap((section) => {
      const version = manifest?.[section]?.[name]
      return typeof version === "string"
        ? [`${section}."${name}": "${version}"`]
        : []
    })
  } catch {
    return []
  }
}

const directCore: Check = {
  checkId: "deps/no-direct-core",
  group: "repo",
  async run({ source, allFiles, changedFiles }) {
    const repo = source.pr?.repoFullName ?? source.repoFullName
    if (repo && !/^tscircuit\//i.test(repo)) return []
    const findings: Finding[] = []
    for (const filePath of allFiles) {
      if (!packageJsonPath.test(filePath)) continue
      const text = await source.readFile(filePath)
      if (!text) continue
      const umbrella = directDeclarations(text, "tscircuit")
      const core = directDeclarations(text, "@tscircuit/core")
      if (!umbrella.length || !core.length) continue
      const change = changedFiles.find((file) => file.filePath === filePath)
      const previous = change
        ? directDeclarations(previousManifest(text, change), "@tscircuit/core")
        : core
      const changed = core.some((entry) => !previous.includes(entry))
      const declarations = [...umbrella, ...core]
      findings.push({
        checkId: this.checkId,
        filePath,
        level: changed ? "error" : "warn",
        message: `${repo ?? filePath} declares ${declarations.join(" and ")}. Bump only tscircuit. Wait for a release that includes the needed @tscircuit/core and keep the code even if CI fails. Do not remove or bump an existing direct @tscircuit/core without an explicit request.`,
      })
    }
    return findings
  },
}

export const packageJsonChecks: Check[] = [packageJsonOneLine, directCore]
