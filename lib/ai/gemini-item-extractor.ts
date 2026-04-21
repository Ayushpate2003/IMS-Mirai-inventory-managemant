const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent'

export const ALLOWED_CATEGORIES = [
  'tools',
  'machinery',
  'electronics',
  'raw materials',
  'components',
  'other',
] as const

export type AllowedCategory = (typeof ALLOWED_CATEGORIES)[number]

export interface GeminiItemExtraction {
  name: string
  category: AllowedCategory
  description: string
  attributes: string[]
  confidence: number
}

function extractJsonObject(text: string): Record<string, unknown> | null {
  const trimmed = text.trim()
  try {
    return JSON.parse(trimmed)
  } catch {
    const first = trimmed.indexOf('{')
    const last = trimmed.lastIndexOf('}')
    if (first === -1 || last === -1 || last <= first) return null
    try {
      return JSON.parse(trimmed.slice(first, last + 1))
    } catch {
      return null
    }
  }
}

function clampConfidence(value: unknown): number {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return 0.35
  return Math.max(0, Math.min(1, parsed))
}

function normalizeCategory(input: unknown): AllowedCategory {
  const value = String(input || '')
    .trim()
    .toLowerCase()

  if (!value) return 'other'
  if (value.includes('tool')) return 'tools'
  if (value.includes('machine') || value.includes('equipment')) return 'machinery'
  if (
    value.includes('electronic') ||
    value.includes('sensor') ||
    value.includes('pcb') ||
    value.includes('circuit')
  ) {
    return 'electronics'
  }
  if (
    value.includes('raw') ||
    value.includes('material') ||
    value.includes('metal') ||
    value.includes('plastic')
  ) {
    return 'raw materials'
  }
  if (
    value.includes('component') ||
    value.includes('part') ||
    value.includes('spare') ||
    value.includes('fitting')
  ) {
    return 'components'
  }
  return 'other'
}

function toStringArray(input: unknown): string[] {
  if (!Array.isArray(input)) return []
  return input
    .map((item) => String(item).trim())
    .filter((item) => item.length > 0)
    .slice(0, 8)
}

export async function extractItemFromImage(params: {
  mimeType: string
  base64Image: string
}): Promise<GeminiItemExtraction> {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    throw new Error('Missing GEMINI_API_KEY environment variable')
  }

  const prompt = `Analyze this image of an inventory item.

Extract:
- item_name (clear, concise)
- category (choose from: tools, machinery, electronics, raw materials, components, other)
- description (1-2 lines)
- visible attributes (color, size, brand if visible)

Return ONLY valid JSON:
{
  "item_name": "",
  "category": "",
  "description": "",
  "attributes": [],
  "confidence": 0-1
}`

  const response = await fetch(`${GEMINI_ENDPOINT}?key=${apiKey}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.2,
      },
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inline_data: {
                mime_type: params.mimeType,
                data: params.base64Image,
              },
            },
          ],
        },
      ],
    }),
  })

  if (!response.ok) {
    const message = await response.text()
    throw new Error(`Gemini request failed (${response.status}): ${message}`)
  }

  const payload = await response.json()
  const text =
    payload?.candidates?.[0]?.content?.parts?.[0]?.text ||
    payload?.candidates?.[0]?.output ||
    ''
  const parsed = extractJsonObject(String(text))

  if (!parsed) {
    throw new Error('Gemini did not return valid JSON')
  }

  const name = String(parsed.item_name || parsed.name || '').trim()
  const description = String(parsed.description || '').trim()

  return {
    name: name || 'Unidentified Item',
    category: normalizeCategory(parsed.category),
    description: description || 'Image-based extraction from uploaded inventory photo.',
    attributes: toStringArray(parsed.attributes),
    confidence: clampConfidence(parsed.confidence),
  }
}
