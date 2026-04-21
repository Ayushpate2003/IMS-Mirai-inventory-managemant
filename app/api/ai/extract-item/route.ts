import { NextResponse } from 'next/server'
import { randomUUID } from 'crypto'

import { supabaseAdmin } from '@/lib/supabase/admin'
import { verifyKeycloakAccessToken } from '@/lib/auth/keycloak-jwt'
import { extractItemFromImage } from '@/lib/ai/gemini-item-extractor'
import { sanitizeStringArray, sanitizeText } from '@/lib/security/sanitize'

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024
const RATE_WINDOW_MS = 60_000
const RATE_LIMIT_MAX = 15
const extractionRateMap = new Map<string, { count: number; startMs: number }>()

async function ensureAuthenticated(request: Request): Promise<boolean> {
  const cookieHeader = request.headers.get('cookie') || ''
  const match = cookieHeader.match(/(?:^|;\s*)kc_token=([^;]+)/)
  const kcToken = match?.[1]

  if (!kcToken) return false
  const payload = await verifyKeycloakAccessToken(decodeURIComponent(kcToken))
  return Boolean(payload)
}

export async function POST(request: Request) {
  try {
    const forwardedFor = request.headers.get('x-forwarded-for') || ''
    const ip = forwardedFor.split(',')[0]?.trim() || 'unknown'
    const nowMs = Date.now()
    const existing = extractionRateMap.get(ip)
    if (!existing || nowMs - existing.startMs > RATE_WINDOW_MS) {
      extractionRateMap.set(ip, { count: 1, startMs: nowMs })
    } else {
      existing.count += 1
      extractionRateMap.set(ip, existing)
      if (existing.count > RATE_LIMIT_MAX) {
        return NextResponse.json(
          { error: 'Too many image analysis requests. Please wait and retry.' },
          { status: 429 }
        )
      }
    }

    const isAuthenticated = await ensureAuthenticated(request)
    if (!isAuthenticated) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const formData = await request.formData()
    const image = formData.get('image')
    if (!(image instanceof File)) {
      return NextResponse.json({ error: 'Image file is required' }, { status: 400 })
    }

    if (!ALLOWED_MIME_TYPES.has(image.type)) {
      return NextResponse.json(
        { error: 'Unsupported file type. Use JPG, PNG, or WEBP.' },
        { status: 400 }
      )
    }

    if (image.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: 'File too large. Maximum size is 5MB.' },
        { status: 400 }
      )
    }

    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return NextResponse.json(
        { error: 'Storage requires SUPABASE_SERVICE_ROLE_KEY' },
        { status: 500 }
      )
    }

    const fileExt = image.name.split('.').pop() || 'jpg'
    const filePath = `ai-items/${Date.now()}-${randomUUID()}.${fileExt}`
    const fileBuffer = Buffer.from(await image.arrayBuffer())

    const { error: uploadError } = await supabaseAdmin.storage
      .from('products')
      .upload(filePath, fileBuffer, {
        contentType: image.type,
        upsert: false,
      })

    if (uploadError) {
      return NextResponse.json(
        { error: `Failed to upload image: ${uploadError.message}` },
        { status: 500 }
      )
    }

    const {
      data: { publicUrl },
    } = supabaseAdmin.storage.from('products').getPublicUrl(filePath)

    const extraction = await extractItemFromImage({
      mimeType: image.type,
      base64Image: fileBuffer.toString('base64'),
    })

    return NextResponse.json({
      name: sanitizeText(extraction.name, 120),
      description: sanitizeText(extraction.description, 400),
      category: extraction.category,
      attributes: sanitizeStringArray(extraction.attributes),
      confidence: extraction.confidence,
      imageUrl: publicUrl,
      lowConfidence: extraction.confidence < 0.6,
      aiGenerated: true,
    })
  } catch (error: any) {
    console.error('[AI Extract Item] Error:', error)
    return NextResponse.json(
      { error: error?.message || 'Failed to analyze image' },
      { status: 500 }
    )
  }
}
