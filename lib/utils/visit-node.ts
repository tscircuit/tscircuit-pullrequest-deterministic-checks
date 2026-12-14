import ts from "typescript"
import type { AstWalkContext } from "./ast-types"
import { checkFunctionNode } from "./check-function-node"
import { isFunctionLike } from "./is-function-like"

export function visitNode(node: ts.Node, ctx: AstWalkContext) {
  if (isFunctionLike(node)) checkFunctionNode(node, ctx)
  ts.forEachChild(node, (child) => visitNode(child, ctx))
}
