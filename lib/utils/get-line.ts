import type ts from "typescript"
import type { AstWalkContext } from "./ast-types"

export function getLine(node: ts.Node, ctx: AstWalkContext): number {
  return (
    ctx.sourceFile.getLineAndCharacterOfPosition(node.getStart(ctx.sourceFile))
      .line + 1
  )
}
