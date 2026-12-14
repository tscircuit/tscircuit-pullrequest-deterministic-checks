import ts from "typescript"
import { isNodeAssertion } from "./is-node-assertion"

export function getDirectLiteralAssertionCase(
  statement: ts.Statement,
): { functionName: string; matcher: string; argumentsKey: string } | undefined {
  if (!ts.isExpressionStatement(statement)) return
  const assertion = statement.expression
  if (!ts.isCallExpression(assertion)) return
  const matcher = assertion.expression
  if (!ts.isPropertyAccessExpression(matcher)) return
  const expectation = matcher.expression
  let operation: ts.Expression | undefined
  if (
    ["toBe", "toEqual", "toStrictEqual"].includes(matcher.name.text) &&
    ts.isCallExpression(expectation) &&
    ts.isIdentifier(expectation.expression) &&
    expectation.expression.text === "expect" &&
    expectation.arguments.length === 1
  ) {
    operation = expectation.arguments[0]
  } else if (
    ["equal", "strictEqual", "deepEqual", "deepStrictEqual"].includes(
      matcher.name.text,
    ) &&
    assertion.arguments.length >= 2 &&
    isNodeAssertion(assertion)
  ) {
    operation = assertion.arguments[0]
  }
  if (
    !operation ||
    !ts.isCallExpression(operation) ||
    !ts.isIdentifier(operation.expression) ||
    operation.arguments.length === 0 ||
    !operation.arguments.every(
      (arg) =>
        ts.isStringLiteral(arg) ||
        ts.isNumericLiteral(arg) ||
        arg.kind === ts.SyntaxKind.TrueKeyword ||
        arg.kind === ts.SyntaxKind.FalseKeyword ||
        arg.kind === ts.SyntaxKind.NullKeyword,
    )
  ) {
    return
  }
  return {
    functionName: operation.expression.text,
    matcher: matcher.name.text,
    argumentsKey: JSON.stringify(
      operation.arguments.map((arg) =>
        ts.isStringLiteral(arg)
          ? ["string", arg.text]
          : ts.isNumericLiteral(arg)
            ? ["number", Number(arg.text)]
            : [arg.kind],
      ),
    ),
  }
}
