import ts from "typescript"
import { listTopLevelFunctionDefinitions } from "./list-top-level-function-definitions"
import type { AstViolation, AstWalkContext } from "./ast-types"
import { getLine } from "./get-line"
import { getSignatureEndLine } from "./get-signature-end-line"
import { isFunctionStatement } from "./is-function-statement"
import { visitNode } from "./visit-node"

export function findAstViolations(params: {
  filePath: string
  content: string
}): AstViolation[] {
  const sourceFile = ts.createSourceFile(
    params.filePath,
    params.content,
    ts.ScriptTarget.Latest,
    true,
  )
  const ctx: AstWalkContext = {
    filePath: params.filePath,
    sourceFile,
    violations: [],
  }
  visitNode(sourceFile, ctx)
  const definitions = listTopLevelFunctionDefinitions(sourceFile)
  const firstDefinition = definitions[0]
  if (definitions.length > 1 && firstDefinition) {
    const { node, definition } = firstDefinition
    ctx.violations.push({
      checkId: "handbook/one-function-per-file",
      line: getLine(definition, ctx),
      signatureEndLine: getSignatureEndLine(node, ctx),
      message: `Touched file defines ${definitions.length} top-level functions; move the extra functions to separate files`,
    })
  }

  if (/(^|\/)index\.tsx?$/.test(params.filePath)) {
    const topLevelFunctionCount =
      sourceFile.statements.filter(isFunctionStatement).length
    if (topLevelFunctionCount > 2) {
      ctx.violations.push({
        checkId: "handbook/entrypoint-pollution",
        line: 1,
        signatureEndLine: 1,
        message: `entrypoint defines ${topLevelFunctionCount} functions; move implementations to sibling modules and import them`,
      })
    }
  }
  return ctx.violations
}
