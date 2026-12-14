import ts from "typescript"
import { createSingleFileProgram } from "./create-single-file-program"

const bindings = new WeakMap<ts.SourceFile, ts.TypeChecker>()
const methods = new Set([
  "ok",
  "equal",
  "strictEqual",
  "deepEqual",
  "deepStrictEqual",
  "partialDeepStrictEqual",
  "notEqual",
  "notStrictEqual",
  "notDeepEqual",
  "notDeepStrictEqual",
  "match",
  "doesNotMatch",
  "throws",
  "doesNotThrow",
  "rejects",
  "doesNotReject",
  "fail",
  "ifError",
])

/** Resolve the receiver so shadowed names and unrelated equality methods stay out. */
export function isNodeAssertion(call: ts.CallExpression): boolean {
  const callee = call.expression
  if (ts.isPropertyAccessExpression(callee) && !methods.has(callee.name.text))
    return false
  const receiver = ts.isPropertyAccessExpression(callee)
    ? callee.expression
    : callee
  if (!ts.isIdentifier(receiver)) return false
  const file = call.getSourceFile()
  if (
    !file.statements.some(
      (statement) =>
        ts.isImportDeclaration(statement) &&
        statement.importClause?.name?.text === receiver.text &&
        ts.isStringLiteral(statement.moduleSpecifier) &&
        [
          "node:assert/strict",
          "assert/strict",
          "node:assert",
          "assert",
        ].includes(statement.moduleSpecifier.text),
    )
  )
    return false
  let checker = bindings.get(file)
  if (!checker) {
    checker = createSingleFileProgram(file).getTypeChecker()
    bindings.set(file, checker)
  }
  const declaration = checker.getSymbolAtLocation(receiver)?.declarations?.[0]
  return (
    declaration !== undefined &&
    ts.isImportClause(declaration) &&
    !declaration.isTypeOnly
  )
}
