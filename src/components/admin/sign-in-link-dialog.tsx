'use client'

import { useRef, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Check, Copy, KeyRound, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import type { User } from '@/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

interface LinkResult {
  url: string
  expiresAt: string
  name: string
  email: string
}

/**
 * Admin → Users: create a one-time sign-in link for a person and copy it,
 * WITHOUT emailing anything. For when their mailbox is rejecting our mail.
 * Nothing is created until the admin clicks "Create link".
 */
export function SignInLinkDialog({
  user,
  onClose,
}: {
  user: User | null
  onClose: () => void
}) {
  const [result, setResult] = useState<LinkResult | null>(null)
  const [copied, setCopied] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const create = useMutation({
    mutationFn: async (userId: string) => {
      const res = await fetch('/api/users/sign-in-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(body.error ?? 'Could not create a sign-in link.')
      return body as LinkResult
    },
    onSuccess: (r) => {
      setResult(r)
      setCopied(false)
    },
    onError: (err: Error) => toast.error(err.message),
  })

  function close() {
    setResult(null)
    setCopied(false)
    create.reset()
    onClose()
  }

  async function copy() {
    if (!result) return
    try {
      await navigator.clipboard.writeText(result.url)
      setCopied(true)
      toast.success('Sign-in link copied')
    } catch {
      // Clipboard can be blocked (e.g. inside an embedded preview). Select the
      // text so a manual copy works.
      inputRef.current?.focus()
      inputRef.current?.select()
      toast.message('Link selected — press Ctrl+C (or ⌘C) to copy it')
    }
  }

  const expires = result
    ? new Date(result.expiresAt).toLocaleString([], {
        weekday: 'short',
        hour: 'numeric',
        minute: '2-digit',
      })
    : ''

  return (
    <Dialog
      open={!!user}
      onOpenChange={(open) => {
        if (!open) close()
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Sign-in link for {user?.name}</DialogTitle>
          <DialogDescription>
            {result ? (
              <>
                Send this to <strong>{result.name}</strong> by Teams, text or
                phone. It signs them straight in — no password or emailed code.
                It works <strong>once</strong> and expires{' '}
                <strong>{expires}</strong>.
              </>
            ) : (
              <>
                Creates a one-time link that signs <strong>{user?.name}</strong>{' '}
                in without a password or emailed code. Nothing is emailed — you
                send it to them yourself. Use it when their email isn&apos;t
                reaching them.
              </>
            )}
          </DialogDescription>
        </DialogHeader>

        {result ? (
          <div className="space-y-3">
            <div className="flex gap-2">
              <Input
                ref={inputRef}
                readOnly
                value={result.url}
                aria-label="Sign-in link"
                className="font-mono text-xs"
                onFocus={(e) => e.currentTarget.select()}
              />
              <Button onClick={copy} className="shrink-0 min-h-11 sm:min-h-0">
                {copied ? (
                  <Check className="w-4 h-4 mr-1.5" />
                ) : (
                  <Copy className="w-4 h-4 mr-1.5" />
                )}
                {copied ? 'Copied' : 'Copy'}
              </Button>
            </div>
            <p className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              Anyone who opens this link is signed in as {result.name}. Only
              send it to them, directly.
            </p>
          </div>
        ) : null}

        <DialogFooter>
          {result ? (
            <Button variant="outline" onClick={close}>
              Done
            </Button>
          ) : (
            <>
              <Button variant="outline" onClick={close} disabled={create.isPending}>
                Cancel
              </Button>
              <Button
                disabled={!user || create.isPending}
                onClick={() => user && create.mutate(user.id)}
              >
                {create.isPending ? (
                  <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                ) : (
                  <KeyRound className="w-4 h-4 mr-1.5" />
                )}
                Create link
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
