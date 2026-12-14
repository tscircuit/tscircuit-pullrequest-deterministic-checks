import ts from "typescript"
import type { AstWalkContext, FunctionLikeNode } from "./ast-types"

/** A function's signature runs from its start to the opening of its body. */
export function getSignatureEndLine(
  node: FunctionLikeNode,
  ctx: AstWalkContext,
): number {
  const signatureEnd = ts.isArrowFunction(node)
    ? node.equalsGreaterThanToken.getStart(ctx.sourceFile)
    : node.body
      ? node.body.getStart(ctx.sourceFile)
      : node.end
  return ctx.sourceFile.getLineAndCharacterOfPosition(signatureEnd).line + 1
}
