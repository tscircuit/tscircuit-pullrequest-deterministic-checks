import ts from "typescript"

export interface SchemaImports {
  zod: Set<string>
  distance: Set<string>
}

export function getSchemaImports(file: ts.SourceFile): SchemaImports {
  const imports: SchemaImports = { zod: new Set(), distance: new Set() }
  for (const statement of file.statements) {
    if (!ts.isImportDeclaration(statement)) continue
    if (!ts.isStringLiteral(statement.moduleSpecifier)) continue
    const clause = statement.importClause
    const bindings = clause?.namedBindings
    if (clause?.isTypeOnly || !bindings) continue
    const moduleName = statement.moduleSpecifier.text
    if (ts.isNamespaceImport(bindings)) {
      if (moduleName === "zod") imports.zod.add(bindings.name.text)
      continue
    }
    if (!ts.isNamedImports(bindings)) continue
    for (const element of bindings.elements) {
      if (element.isTypeOnly) continue
      const importedName = (element.propertyName ?? element.name).text
      if (moduleName === "zod" && importedName === "z") {
        imports.zod.add(element.name.text)
      }
      if (
        /^(?:src\/|(?:\.\.?\/)+)units(?:\/index)?$/.test(moduleName) &&
        importedName === "distance"
      ) {
        imports.distance.add(element.name.text)
      }
    }
  }
  return imports
}
