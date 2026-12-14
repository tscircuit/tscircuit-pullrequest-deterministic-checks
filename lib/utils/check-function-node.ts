import ts from "typescript"
import type { AstWalkContext, FunctionLikeNode } from "./ast-types"
import { getEnclosingFunction } from "./get-enclosing-function"
import { getFunctionName } from "./get-function-name"
import { getLine } from "./get-line"
import { getSignatureEndLine } from "./get-signature-end-line"
import { isInlineCallback } from "./is-inline-callback"
import { isReactComponentName } from "./is-react-component-name"

export function checkFunctionNode(node: FunctionLikeNode, ctx: AstWalkContext) {
  const functionName = getFunctionName(node)
  if (node.parameters.length > 2 && !isInlineCallback(node)) {
    ctx.violations.push({
      checkId: "handbook/two-parameter-rule",
      line: getLine(node, ctx),
      signatureEndLine: getSignatureEndLine(node, ctx),
      message: `${functionName}() takes ${node.parameters.length} params; use one named-params object, or (params, ctx)`,
    })
  }
  const enclosingFunction = getEnclosingFunction(node)
  const isNamedDeclaration =
    ts.isFunctionDeclaration(node) ||
    ((ts.isArrowFunction(node) || ts.isFunctionExpression(node)) &&
      ts.isVariableDeclaration(node.parent))
  if (!enclosingFunction || !isNamedDeclaration) return
  const enclosingName = getFunctionName(enclosingFunction)
  const isInsideComponent =
    ctx.filePath.endsWith("x") && isReactComponentName(enclosingName)
  const isInsideTestCallback =
    /\.test\.tsx?$/.test(ctx.filePath) && enclosingName === "<anonymous>"
  if (isInsideComponent || isInsideTestCallback) return
  ctx.violations.push({
    checkId: "handbook/no-named-closures",
    line: getLine(node, ctx),
    signatureEndLine: getSignatureEndLine(node, ctx),
    message: `${functionName}() is a named closure inside ${enclosingName}(); hoist it to module scope`,
  })
}
