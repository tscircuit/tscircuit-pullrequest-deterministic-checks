import ts from "typescript"

export function getDirectLiteralAssertionCase(
  statement: ts.Statement,
): { functionName: string; matcher: string; argumentsKey: string } | undefined {
  if (!ts.isExpressionStatement(statement)) return
  const assertion = statement.expression
  if (!ts.isCallExpression(assertion)) return
  const matcher = assertion.expression
  if (!ts.isPropertyAccessExpression(matcher)) return
  if (!["toBe", "toEqual", "toStrictEqual"].includes(matcher.name.text)) return
  const expectation = matcher.expression
  if (
    !ts.isCallExpression(expectation) ||
    !ts.isIdentifier(expectation.expression) ||
    expectation.expression.text !== "expect" ||
    expectation.arguments.length !== 1
  ) {
    return
  }
  const operation = expectation.arguments[0]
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
