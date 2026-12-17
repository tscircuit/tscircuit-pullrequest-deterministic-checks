export function packageJsonDiff(params: {
  removedLines: string[]
  addedLines: string[]
}): string {
  return [
    "diff --git a/package.json b/package.json",
    "--- a/package.json",
    "+++ b/package.json",
    `@@ -1,${params.removedLines.length + 1} +1,${params.addedLines.length + 1} @@`,
    " {",
    ...params.removedLines.map((line) => `-${line}`),
    ...params.addedLines.map((line) => `+${line}`),
  ].join("\n")
}
