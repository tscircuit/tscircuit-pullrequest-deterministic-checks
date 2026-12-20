import { getPathFromFileHeader } from "./get-path-from-file-header"
/** Fallback for diffs without ---/+++ lines (binary or mode-only changes). */
export function getPathFromDiffGitLine(diffGitLine: string): string {
  const pathPair = diffGitLine.slice("diff --git ".length)
  if (pathPair.startsWith('"')) {
    let escaped = false
    for (let index = 1; index < pathPair.length; index++) {
      const character = pathPair[index]
      if (escaped) {
        escaped = false
      } else if (character === "\\") {
        escaped = true
      } else if (character === '"') {
        if (pathPair[index + 1] === " ") {
          return getPathFromFileHeader(pathPair.slice(index + 2)) ?? ""
        }
        break
      }
    }
  }
  const quotedMatch = pathPair.match(/ ("b\/.*")$/)
  if (quotedMatch) return getPathFromFileHeader(quotedMatch[1]!) ?? ""
  // without a rename both sides are the same path, which disambiguates names containing " b/"
  const halfLength = (pathPair.length - " ".length) / 2
  const samePath = pathPair.slice("a/".length, halfLength)
  if (pathPair === `a/${samePath} b/${samePath}`) return samePath
  const plainMatch = pathPair.match(/^a\/(.+) b\/(.+)$/)
  return plainMatch?.[2] ?? ""
}
