const CONTROL_CHARS_REGEX = /[\u0000-\u001F\u007F]/g

export function sanitizeText(input: unknown, maxLength = 500): string {
  return String(input ?? '')
    .replace(CONTROL_CHARS_REGEX, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength)
}

export function sanitizeNullableText(
  input: unknown,
  maxLength = 500
): string | null {
  const value = sanitizeText(input, maxLength)
  return value.length > 0 ? value : null
}

export function sanitizeStringArray(input: unknown, maxItems = 8): string[] {
  if (!Array.isArray(input)) return []
  return input
    .map((item) => sanitizeText(item, 80))
    .filter((item) => item.length > 0)
    .slice(0, maxItems)
}
