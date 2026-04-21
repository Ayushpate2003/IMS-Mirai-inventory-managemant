import { test, expect } from '@playwright/test'

import {
  sanitizeNullableText,
  sanitizeStringArray,
  sanitizeText,
} from '@/lib/security/sanitize'

test.describe('sanitize helpers', () => {
  test('sanitizeText removes control chars and trims', async () => {
    const value = sanitizeText('  Motor\u0000\tController  ')
    expect(value).toBe('Motor Controller')
  })

  test('sanitizeNullableText returns null for empty-like input', async () => {
    const value = sanitizeNullableText('   ')
    expect(value).toBeNull()
  })

  test('sanitizeStringArray filters and limits values', async () => {
    const result = sanitizeStringArray([' red ', '', 'brand-x', 123, null], 3)
    expect(result).toEqual(['red', 'brand-x', '123'])
  })
})
