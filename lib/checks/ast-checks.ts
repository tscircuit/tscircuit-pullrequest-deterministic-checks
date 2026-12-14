import type { Check, CheckContext, Finding } from "../types"
import { cached, hashText } from "../utils/cache"
import { isCheckedCodeFile } from "../utils/line-check-helpers"
import { findAstViolations } from "../utils/find-ast-violations"
import type { AstViolation } from "../utils/ast-types"

/** Bump when the AST rules change so cached results are recomputed. */
const AST_RULES_VERSION = "4"

function getCachedAstViolations(params: {
  filePath: string
  content: string
}): Promise<AstViolation[]> {
  return cached(
    {
      // the rules depend on the path (tsx, test file, index), not only the content
      cacheKey: `ast:${AST_RULES_VERSION}:${params.filePath}:${hashText(params.content)}`,
    },
    async () => findAstViolations(params),
  )
}

/**
 * Parse changed files in full. The function-count rule is file-wide; other
 * AST rules generally report only newly touched signatures.
 */
const astHandbookChecks: Check = {
  checkId: "handbook/ast",
  group: "diff",
  async run(ctx: CheckContext) {
    const findings: Finding[] = []
    for (const changedFile of ctx.changedFiles) {
      if (
        changedFile.status === "deleted" ||
        !isCheckedCodeFile(changedFile.filePath)
      )
        continue
      const content = await ctx.source.readFile(changedFile.filePath)
      if (!content) continue
      const addedLineNumbers = changedFile.addedLines.map(
        (addedLine) => addedLine.line,
      )
      const violations = await getCachedAstViolations({
        filePath: changedFile.filePath,
        content,
      })
      for (const violation of violations) {
        const isFunctionCountRule =
          violation.checkId === "handbook/one-function-per-file"
        const isEntrypointRule =
          violation.checkId === "handbook/entrypoint-pollution"
        const touchesSignature = addedLineNumbers.some(
          (lineNumber) =>
            lineNumber >= violation.line &&
            lineNumber <= violation.signatureEndLine,
        )
        if (!isEntrypointRule && !isFunctionCountRule && !touchesSignature) {
          continue
        }
        findings.push({
          checkId: violation.checkId,
          level: isEntrypointRule ? "warn" : "error",
          filePath: changedFile.filePath,
          line: violation.line,
          message: violation.message,
          why:
            violation.checkId === "handbook/entrypoint-pollution"
              ? "tscircuit/handbook: avoid polluting entrypoint files"
              : isFunctionCountRule
                ? "Keep top-level function implementations in separate files"
                : 'Shibo: "a three-parameter nested helper, both against handbook guidance"',
        })
      }
    }
    return findings
  },
}

export const astChecks: Check[] = [astHandbookChecks]
