import type ts from "typescript"

export interface AstViolation {
  checkId:
    | "handbook/two-parameter-rule"
    | "handbook/no-named-closures"
    | "handbook/entrypoint-pollution"
    | "handbook/one-function-per-file"
  line: number
  /** Last line of the signature: a change anywhere in it counts as touching it */
  signatureEndLine: number
  message: string
}

export type FunctionLikeNode =
  | ts.FunctionDeclaration
  | ts.FunctionExpression
  | ts.ArrowFunction
  | ts.MethodDeclaration
  | ts.ConstructorDeclaration

export interface AstWalkContext {
  filePath: string
  sourceFile: ts.SourceFile
  violations: AstViolation[]
}
