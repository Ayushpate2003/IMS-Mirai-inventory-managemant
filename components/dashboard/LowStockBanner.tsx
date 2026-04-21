'use client'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { AlertTriangle, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useState } from 'react'
import Link from 'next/link'

export function LowStockBanner({ count }: { count: number }) {
  const [isVisible, setIsVisible] = useState(true)

  if (!isVisible || count === 0) return null

  return (
    <Alert variant="destructive" className="mb-6 relative bg-amber-50 text-amber-900 border-amber-200 shadow-sm animate-in fade-in slide-in-from-top-4 duration-500">
      <AlertTriangle className="h-4 w-4 text-amber-600" />
      <AlertTitle className="font-bold text-amber-800">Critical Stock Warning</AlertTitle>
      <AlertDescription className="text-amber-700">
        There are <span className="font-bold">{count} products</span> currently below their minimum safety threshold.
        <Link href="/admin/alerts" className="ml-2 underline font-bold hover:text-amber-900 transition-colors">
          Manage Inventory →
        </Link>
      </AlertDescription>
      <Button
        variant="ghost"
        size="icon"
        className="absolute top-2 right-2 h-6 w-6 text-amber-600 hover:bg-amber-100 hover:text-amber-900"
        onClick={() => setIsVisible(false)}
      >
        <X className="h-4 w-4" />
      </Button>
    </Alert>
  )
}
