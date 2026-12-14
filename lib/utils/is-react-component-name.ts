export function isReactComponentName(functionName: string): boolean {
  return /^[A-Z]/.test(functionName) || /^use[A-Z]/.test(functionName)
}
