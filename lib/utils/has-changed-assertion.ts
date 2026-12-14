import ts from "typescript"
import { isNodeAssertion } from "./is-node-assertion"

export function hasChangedAssertion(params: {
  file: ts.SourceFile
  body: ts.Node
  start: number
  addedLines: Set<number>
}): boolean {
  const { file, body, start, addedLines } = params
  const headerStartLine = file.getLineAndCharacterOfPosition(start).line + 1
  const headerEndLine =
    file.getLineAndCharacterOfPosition(body.getStart(file)).line + 1
  let headerChanged = false
  for (let line = headerStartLine; line <= headerEndLine; line++) {
    if (addedLines.has(line)) {
      headerChanged = true
      break
    }
  }

  const pending = [body]
  while (pending.length) {
    const node = pending.pop()
    if (!node || ts.isFunctionLike(node)) continue
    if (
      ts.isCallExpression(node) &&
      ((ts.isIdentifier(node.expression) &&
        node.expression.text === "expect") ||
        isNodeAssertion(node))
    ) {
      let assertion: ts.Node = node
      while (
        (ts.isPropertyAccessExpression(assertion.parent) ||
          ts.isCallExpression(assertion.parent)) &&
        assertion.parent.expression === assertion
      ) {
        assertion = assertion.parent
      }
      if (headerChanged) return true
      const firstLine =
        file.getLineAndCharacterOfPosition(node.getStart(file)).line + 1
      const lastLine =
        file.getLineAndCharacterOfPosition(assertion.end - 1).line + 1
      for (let line = firstLine; line <= lastLine; line++) {
        if (addedLines.has(line)) return true
      }
    }
    ts.forEachChild(node, (child) => {
      pending.push(child)
    })
  }
  return false
}
