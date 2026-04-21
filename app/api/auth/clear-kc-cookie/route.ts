import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

/** Clears httpOnly `kc_token` (client JS cannot delete it). */
export async function POST() {
  const cookieStore = await cookies()
  cookieStore.delete('kc_token')
  return NextResponse.json({ success: true })
}
