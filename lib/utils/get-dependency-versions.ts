export type PackageName = string

const DEPENDENCY_LINE_PATTERN =
  /^\s*-?\s*["']?(@?[\w./-]+?)(?:@[^"':\s]+)?["']?\s*:\s*["']([^"']+)["']/

/** Collect every version string associated with each package key in diff lines. */
export function getDependencyVersions(
  lines: string[],
): Map<PackageName, Set<string>> {
  const versionsByName = new Map<PackageName, Set<string>>()
  for (const text of lines) {
    const match = text.match(DEPENDENCY_LINE_PATTERN)
    if (
      match &&
      !/^(version|name|description|main|types|module|type|license)$/.test(
        match[1]!,
      )
    ) {
      const packageName = match[1]!
      const version = match[2]!
      const existing = versionsByName.get(packageName)
      if (existing) {
        existing.add(version)
      } else {
        versionsByName.set(packageName, new Set([version]))
      }
    }
  }
  return versionsByName
}
