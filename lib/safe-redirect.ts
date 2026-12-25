/** Keeps redirects inside this site: only plain paths like "/thanh-vien" are allowed. */
export function safeNextPath(value: string | null | undefined, fallback = "/thanh-vien") {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback
  return value
}
