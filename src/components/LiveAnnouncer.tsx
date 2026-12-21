'use client'

import { useEffect, useState } from 'react'
import { useToasterStore } from 'react-hot-toast'
import { subscribeToAnnouncements, type Announcement } from '@/lib/announce'

/**
 * The app's two persistent live regions. Rendered once (Providers) so they
 * exist before anything is announced. Each announcement mounts a fresh child
 * (keyed by id) so an identical message announced twice is still re-read.
 */
export function LiveAnnouncer() {
  const [polite, setPolite] = useState<Announcement | null>(null)
  const [assertive, setAssertive] = useState<Announcement | null>(null)

  const { toasts } = useToasterStore()

  useEffect(
    () =>
      subscribeToAnnouncements((announcement) => {
        const { politeness, toastId } = announcement
        const [setCurrent, setOther] =
          politeness === 'assertive' ? [setAssertive, setPolite] : [setPolite, setAssertive]

        setCurrent(announcement)
        // A toast can switch from polite progress to an assertive failure.
        if (toastId !== undefined) {
          setOther((previous) => (previous?.toastId === toastId ? null : previous))
        }
      }),
    []
  )

  // Visibility changes at dismissal, before the exit animation removes the toast.
  // Drop the message so reusing a toast id cannot resurrect an old announcement.
  if (polite?.toastId !== undefined && !toasts.some((t) => t.id === polite.toastId && t.visible)) {
    setPolite(null)
  }
  if (
    assertive?.toastId !== undefined &&
    !toasts.some((t) => t.id === assertive.toastId && t.visible)
  ) {
    setAssertive(null)
  }

  return (
    <>
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
        data-testid="live-polite"
      >
        {polite && <span key={polite.id}>{polite.message}</span>}
      </div>
      <div
        role="alert"
        aria-live="assertive"
        aria-atomic="true"
        className="sr-only"
        data-testid="live-assertive"
      >
        {assertive && <span key={assertive.id}>{assertive.message}</span>}
      </div>
    </>
  )
}
