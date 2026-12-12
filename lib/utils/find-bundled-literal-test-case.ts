import ts from "typescript"
import { getDirectLiteralAssertionCase } from "./get-direct-literal-assertion-case"

export function findBundledLiteralTestCase(params: {
  file: ts.SourceFile
  call: ts.CallExpression
  addedLines: Set<number>
}): number | undefined {
  const { file, call, addedLines } = params
  // test.each(...) names separate cases; don't second-guess that structure.
  if (ts.isCallExpression(call.expression)) return
  const callback = call.arguments[1]
  if (
    !callback ||
    !(ts.isArrowFunction(callback) || ts.isFunctionExpression(callback)) ||
    !ts.isBlock(callback.body)
  ) {
    return
  }

  const statements = callback.body.statements
  const headerLine =
    file.getLineAndCharacterOfPosition(call.getStart(file)).line + 1
  const bodyLine =
    file.getLineAndCharacterOfPosition(callback.body.getStart(file)).line + 1
  for (let i = 1; i < statements.length; i++) {
    const first = statements[i - 1]
    const second = statements[i]
    if (!first || !second) continue
    const a = getDirectLiteralAssertionCase(first)
    const b = getDirectLiteralAssertionCase(second)
    if (
      !a ||
      !b ||
      a.functionName !== b.functionName ||
      a.matcher !== b.matcher ||
      a.argumentsKey === b.argumentsKey
    ) {
      continue
    }
    const startLine =
      file.getLineAndCharacterOfPosition(first.getStart(file)).line + 1
    const secondLine =
      file.getLineAndCharacterOfPosition(second.getStart(file)).line + 1
    const endLine = file.getLineAndCharacterOfPosition(second.end - 1).line + 1
    for (const line of addedLines) {
      if (
        (line >= startLine && line <= endLine) ||
        (line >= headerLine && line <= bodyLine)
      ) {
        return secondLine
      }
    }
  }
}
