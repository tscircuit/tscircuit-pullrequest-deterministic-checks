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
    const parsedManifest: unknown = JSON.parse(packageJsonText)
    if (
      !parsedManifest ||
      typeof parsedManifest !== "object" ||
      Array.isArray(parsedManifest)
    ) {
      return null
    }
    const manifestRecord = parsedManifest as Record<string, unknown>
    // a name can appear in several sections with different versions, so keep every pair
    return new Set(
      DEPENDENCY_SECTION_NAMES.flatMap((sectionName) => {
        const section = manifestRecord[sectionName]
        if (!section || typeof section !== "object" || Array.isArray(section)) {
          return []
        }
        return Object.entries(section).map(
          ([packageName, version]) => `${packageName}@${version}`,
        )
      }),
    )
  } catch {
    return null
  }
}
