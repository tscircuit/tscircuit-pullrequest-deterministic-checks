const DEPENDENCY_SECTION_NAMES = [
  "dependencies",
  "devDependencies",
  "peerDependencies",
  "optionalDependencies",
] as const

type DependencyDeclaration = string

/** "name@version" for every entry in a package.json's dependency sections (not scripts, bin, etc). */
export function getDeclaredDependencies(
  packageJsonText: string | null,
): Set<DependencyDeclaration> | null {
  if (!packageJsonText) return null
  try {
    const packageJson = JSON.parse(packageJsonText) as Partial<
      Record<(typeof DEPENDENCY_SECTION_NAMES)[number], Record<string, string>>
    >
    // a name can appear in several sections with different versions, so keep every pair
    return new Set(
      DEPENDENCY_SECTION_NAMES.flatMap((sectionName) =>
        Object.entries(packageJson[sectionName] ?? {}).map(
          ([packageName, version]) => `${packageName}@${version}`,
        ),
      ),
    )
  } catch {
    return null
  }
}
