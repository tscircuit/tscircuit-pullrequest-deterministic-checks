export interface HunkState {
  oldLineNumber: number
  newLineNumber: number
  remainingOldLines: number
  remainingNewLines: number
}

export function parseHunkHeader(hunkHeader: string): HunkState {
  const match = hunkHeader.match(/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/)
  return {
    oldLineNumber: Number(match?.[1] ?? 0),
    newLineNumber: Number(match?.[3] ?? 0),
    remainingOldLines: Number(match?.[2] ?? 1),
    remainingNewLines: Number(match?.[4] ?? 1),
  }
}
