import { test, expect } from '@playwright/test'

test.describe('POST /api/ai/extract-item', () => {
  test('returns 401 without authentication', async ({ request }) => {
    const res = await request.post('/api/ai/extract-item', {
      multipart: {
        image: {
          name: 'item.jpg',
          mimeType: 'image/jpeg',
          buffer: Buffer.from([1, 2, 3]),
        },
      },
    })

    expect(res.status()).toBe(401)
  })

  test('rejects unauthenticated request even with invalid file type', async ({
    request,
  }) => {
    const res = await request.post('/api/ai/extract-item', {
      multipart: {
        image: {
          name: 'note.txt',
          mimeType: 'text/plain',
          buffer: Buffer.from('hello'),
        },
      },
    })

    expect(res.status()).toBe(401)
  })
})
