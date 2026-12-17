import { type HunkState, parseHunkHeader } from "./parse-hunk-header"
import { getPathFromDiffGitLine } from "./get-path-from-diff-git-line"
import { getPathFromFileHeader } from "./get-path-from-file-header"
import { unquoteGitPath } from "./unquote-git-path"
import type { ChangedFile } from "../types"

/**
 * Parse `git diff` / GitHub diff output into per-file added/removed lines.
 * Hunk lengths from the @@ header decide where a hunk ends, so content lines
 * like "++ counter" are never mistaken for file headers.
 */
export function parseUnifiedDiff(diffText: string): ChangedFile[] {
  const changedFiles: ChangedFile[] = []
  let current: ChangedFile | null = null
  let hunk: HunkState | null = null

  for (const diffLine of diffText.split("\n")) {
    // CRLF only matters for headers; hunk content keeps its \r
    const isInsideHunk =
      hunk !== null &&
      (hunk.remainingOldLines > 0 || hunk.remainingNewLines > 0)
    const rawLine = isInsideHunk ? diffLine : diffLine.replace(/\r$/, "")
    if (current && hunk && isInsideHunk) {
      if (rawLine.startsWith("+")) {
        current.addedLines.push({
          line: hunk.newLineNumber,
          text: rawLine.slice(1),
        })
        hunk.newLineNumber++
        hunk.remainingNewLines--
      } else if (rawLine.startsWith("-")) {
        current.removedLineNumbers ??= []
        current.removedLineNumbers.push(hunk.oldLineNumber)
        current.removedLines.push(rawLine.slice(1))
        hunk.oldLineNumber++
        hunk.remainingOldLines--
      } else if (!rawLine.startsWith("\\")) {
        hunk.newLineNumber++
        hunk.oldLineNumber++
        hunk.remainingOldLines--
        hunk.remainingNewLines--
      }
      continue
    }
    if (rawLine.startsWith("diff --git ")) {
      current = {
        filePath: getPathFromDiffGitLine(rawLine),
        status: "modified",
        addedLines: [],
        removedLines: [],
      }
      hunk = null
      changedFiles.push(current)
      continue
    }
    if (!current) continue
    if (rawLine.startsWith("@@")) hunk = parseHunkHeader(rawLine)
    else if (rawLine.startsWith("new file mode")) current.status = "added"
    else if (rawLine.startsWith("deleted file mode")) current.status = "deleted"
    else if (rawLine.startsWith("rename from ")) {
      current.previousFilePath = unquoteGitPath(
        rawLine.slice("rename from ".length),
      )
    } else if (rawLine.startsWith("rename to ")) {
      current.status = "renamed"
      current.filePath = unquoteGitPath(rawLine.slice("rename to ".length))
    } else if (rawLine.startsWith("+++ ")) {
      current.filePath =
        getPathFromFileHeader(rawLine.slice(4)) ?? current.filePath
    } else if (rawLine.startsWith("--- ") && current.filePath === "") {
      current.filePath = getPathFromFileHeader(rawLine.slice(4)) ?? ""
    }
  }
  return changedFiles.filter((changedFile) => changedFile.filePath !== "")
}
export { unquoteGitPath }
