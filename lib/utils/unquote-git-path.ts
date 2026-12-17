const C_ESCAPES: Record<string, number> = {
  a: 7,
  b: 8,
  t: 9,
  n: 10,
  v: 11,
  f: 12,
  r: 13,
  '"': 34,
  "\\": 92,
}

/** Git quotes paths with special characters as C strings, e.g. "lib/caf\303\251.ts". */
export function unquoteGitPath(rawPath: string): string {
  if (!rawPath.startsWith('"') || !rawPath.endsWith('"')) return rawPath
  const quotedBody = rawPath.slice(1, -1)
  const pathBytes: number[] = []
  // iterate by code point so characters outside the BMP (e.g. emoji) stay intact
  const characters = Array.from(quotedBody)
  for (let index = 0; index < characters.length; index++) {
    const character = characters[index]!
    if (character !== "\\") {
      pathBytes.push(...new TextEncoder().encode(character))
      continue
    }
    const octalDigits = characters.slice(index + 1, index + 4).join("")
    if (/^[0-7]{3}$/.test(octalDigits)) {
      pathBytes.push(Number.parseInt(octalDigits, 8))
      index += 3
    } else {
      const escapedCharacter = characters[index + 1] ?? ""
      pathBytes.push(
        C_ESCAPES[escapedCharacter] ?? escapedCharacter.charCodeAt(0),
      )
      index += 1
    }
  }
  return new TextDecoder().decode(new Uint8Array(pathBytes))
}
