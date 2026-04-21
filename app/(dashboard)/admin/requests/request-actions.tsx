'use client'

import { useState } from 'react'
import { Check, X, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { processInventoryRequest } from '@/lib/actions/requests'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

export function RequestActions({ requestId }: { requestId: string }) {
  const [isPending, setIsPending] = useState(false)
  const [open, setOpen] = useState(false)
  const [adminNote, setAdminNote] = useState('')
  const [decision, setDecision] = useState<'approved' | 'rejected' | null>(null)

  const handleAction = async () => {
    if (!decision) return
    setIsPending(true)
    try {
      await processInventoryRequest(requestId, decision, adminNote)
      toast.success(`Request ${decision === 'approved' ? 'approved' : 'rejected'}`)
      setOpen(false)
    } catch (err: any) {
      toast.error(err.message || 'Failed to process request')
    } finally {
      setIsPending(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <div className="flex justify-end gap-2 text-right">
        <DialogTrigger asChild onClick={() => setDecision('rejected')}>
          <Button variant="outline" size="sm" className="h-8 w-8 p-0 text-destructive hover:text-destructive hover:bg-destructive/10">
            <X className="h-4 w-4" />
          </Button>
        </DialogTrigger>
        <DialogTrigger asChild onClick={() => setDecision('approved')}>
          <Button variant="default" size="sm" className="h-8 w-8 p-0 bg-green-600 hover:bg-green-700">
            <Check className="h-4 w-4" />
          </Button>
        </DialogTrigger>
      </div>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{decision === 'approved' ? 'Approve Request' : 'Reject Request'}</DialogTitle>
          <DialogDescription>
            {decision === 'approved' 
              ? 'Are you sure you want to approve this request? Stock will be deducted immediately.' 
              : 'Please provide a reason for rejecting this request.'}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="note">Admin Note (optional)</Label>
            <Textarea
              id="note"
              placeholder="Add a comment for the user..."
              value={adminNote}
              onChange={(e) => setAdminNote(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={isPending}>Cancel</Button>
          <Button 
            variant={decision === 'approved' ? 'default' : 'destructive'} 
            onClick={handleAction} 
            disabled={isPending}
            className={decision === 'approved' ? 'bg-green-600 hover:bg-green-700' : ''}
          >
            {isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
            {decision === 'approved' ? 'Confirm Approval' : 'Confirm Rejection'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
