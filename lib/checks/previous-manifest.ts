import type { ChangedFile } from "../types"
// Reconstruct the base from the diff so peer deps and overrides can't be
// mistaken for direct dependencies, even in a single-line manifest.
export function previousManifest(text: string, change: ChangedFile) {
  if (change.status === "added") return ""
  const added = new Set(change.addedLines.map(({ line }) => line))
  const lines = text.split("\n").filter((_, index) => !added.has(index + 1))
  change.removedLineNumbers?.forEach((line, index) => {
    lines.splice(line - 1, 0, change.removedLines[index]!)
  })
  return lines.join("\n")
}
