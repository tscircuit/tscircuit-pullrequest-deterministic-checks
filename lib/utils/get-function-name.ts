import ts from "typescript"
import type { FunctionLikeNode } from "./ast-types"

export function getFunctionName(node: FunctionLikeNode): string {
  if (node.name && ts.isIdentifier(node.name)) return node.name.text
  if (
    ts.isVariableDeclaration(node.parent) &&
    ts.isIdentifier(node.parent.name)
  ) {
    return node.parent.name.text
  }
  return "<anonymous>"
}
