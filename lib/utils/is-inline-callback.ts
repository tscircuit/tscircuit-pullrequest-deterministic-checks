import ts from "typescript"
import type { FunctionLikeNode } from "./ast-types"

/** Callbacks passed straight to a call (`.reduce((acc, x, i) => …)`) have API-dictated arity. */
export function isInlineCallback(node: FunctionLikeNode): boolean {
  return (
    (ts.isArrowFunction(node) || ts.isFunctionExpression(node)) &&
    (ts.isCallExpression(node.parent) || ts.isNewExpression(node.parent))
  )
}
