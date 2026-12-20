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
  if (rawPath.length < 2 || !rawPath.startsWith('"') || !rawPath.endsWith('"'))
    return rawPath
  const quotedBody = rawPath.slice(1, -1)
  const pathBytes: number[] = []
  const encoder = new TextEncoder()
  // iterate by code point so characters outside the BMP (e.g. emoji) stay intact
  const characters = Array.from(quotedBody)
  for (let index = 0; index < characters.length; index++) {
    const character = characters[index]!
    if (character !== "\\") {
      pathBytes.push(...encoder.encode(character))
      continue
    }
    if (index + 1 >= characters.length) {
      pathBytes.push(C_ESCAPES["\\"]!)
      continue
    }
    const octalDigits = characters.slice(index + 1, index + 4).join("")
    if (/^[0-7]{3}$/.test(octalDigits)) {
      pathBytes.push(Number.parseInt(octalDigits, 8))
      index += 3
    } else {
      const escapedCharacter = characters[index + 1]!
      if (Object.hasOwn(C_ESCAPES, escapedCharacter)) {
        pathBytes.push(C_ESCAPES[escapedCharacter]!)
      } else {
        pathBytes.push(...encoder.encode(escapedCharacter))
      }
      index += 1
    }
  }
  return new TextDecoder().decode(new Uint8Array(pathBytes))
}
