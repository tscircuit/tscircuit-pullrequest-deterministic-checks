import { unquoteGitPath } from "./unquote-git-path"
/** "b/lib/x.ts" or "\"b/lib/x.ts\"" → "lib/x.ts"; "/dev/null" → null */
export function getPathFromFileHeader(headerPath: string): string | null {
  const unquotedPath = unquoteGitPath(headerPath.trim())
  if (unquotedPath === "/dev/null") return null
  return unquotedPath.replace(/^[ab]\//, "")
}
