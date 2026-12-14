import type ts from "typescript"
import type { FunctionLikeNode } from "./ast-types"
import { isFunctionLike } from "./is-function-like"

export function getEnclosingFunction(
  node: ts.Node,
): FunctionLikeNode | undefined {
  let ancestor = node.parent
  while (ancestor) {
    if (isFunctionLike(ancestor)) return ancestor
    ancestor = ancestor.parent
  }
  return undefined
}
