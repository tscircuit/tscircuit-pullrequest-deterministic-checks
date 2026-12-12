import ts from "typescript"
import type { Check, Finding } from "../types"
import { findBundledLiteralTestCase } from "../utils/find-bundled-literal-test-case"
import { getAssertionLoopBody } from "../utils/get-assertion-loop-body"
import { hasChangedAssertion } from "../utils/has-changed-assertion"
import { isTestCall } from "../utils/is-test-call"
import { getCodeChanges } from "../utils/line-check-helpers"

const checkId = "tests/keep-tests-shallow"
const testFilePattern = /\.(test|spec)\.[cm]?[jt]sx?$/

function findShallowTestFindings(params: {
  file: ts.SourceFile
  addedLines: Set<number>
}): Finding[] {
  const { file, addedLines } = params
  const findings: Finding[] = []
  const why =
    "Seve: keep tests shallow; avoid building abstractions inside tests."
  const pending: Array<{ node: ts.Node; insideTest: boolean }> = [
    { node: file, insideTest: false },
  ]
  while (pending.length) {
    const entry = pending.pop()
    if (!entry) break
    const { node, insideTest } = entry
    const loopBody = insideTest ? getAssertionLoopBody(node) : undefined
    const isNamedHelper =
      ts.isFunctionDeclaration(node) ||
      ((ts.isArrowFunction(node) || ts.isFunctionExpression(node)) &&
        ts.isVariableDeclaration(node.parent))
    const helperBody = isNamedHelper ? node.body : undefined
    const body = loopBody ?? helperBody
    if (body) {
      const start = node.getStart(file)
      if (hasChangedAssertion({ file, body, start, addedLines })) {
        findings.push({
          checkId,
          level: "warn",
          filePath: file.fileName,
          line: file.getLineAndCharacterOfPosition(start).line + 1,
          message: loopBody
            ? "Keep the test shallow: write each input and expected result as a direct assertion rather than looping over assertions."
            : "Keep the test shallow: write the assertion in the test body rather than hiding it in a helper.",
          why,
        })
        continue
      }
    }
    const startsTest = ts.isCallExpression(node) && isTestCall(node)
    if (startsTest) {
      const line = findBundledLiteralTestCase({ file, call: node, addedLines })
      if (line !== undefined) {
        findings.push({
          checkId: "tests/one-scenario-per-test",
          level: "warn",
          filePath: file.fileName,
          line,
          message:
            "Consecutive assertions exercise different literal inputs. If these are independent cases, use separate tests or named test.each cases.",
          why: "Keep each test focused on one scenario.",
        })
      }
    }
    const inTest = insideTest || startsTest
    ts.forEachChild(node, (child) => {
      pending.push({ node: child, insideTest: inTest })
    })
  }
  return findings
}

export const shallowTestCheck: Check = {
  checkId,
  group: "diff",
  async run(ctx) {
    const findings: Finding[] = []
    for (const change of getCodeChanges(ctx)) {
      if (!testFilePattern.test(change.filePath) || !change.addedLines.length) {
        continue
      }
      const content = await ctx.source.readFile(change.filePath)
      if (content === null) continue
      findings.push(
        ...findShallowTestFindings({
          file: ts.createSourceFile(
            change.filePath,
            content,
            ts.ScriptTarget.Latest,
            true,
          ),
          addedLines: new Set(change.addedLines.map(({ line }) => line)),
        }),
      )
    }
    return findings
  },
}
