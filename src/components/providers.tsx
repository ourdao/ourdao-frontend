'use client'

import { QueryCache, QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import toast, { Toaster } from 'react-hot-toast'
import { ThemeProvider } from 'next-themes'
import { WalletProvider } from '@/lib/wallet'
import { QUERY_STALE_TIME_MS } from '@/constants'
import { LiveAnnouncer } from '@/components/LiveAnnouncer'
import { SkipLink } from '@/components/SkipLink'
import { reportError } from '@/lib/error-reporting'
import { logger } from '@/lib/logger'
import { RpcConnectivityProvider, useRpcConnectivity } from '@/lib/rpc-connectivity'

function QueryLifecycleSync() {
  const queryClient = useQueryClient()
  const { reportRpcError, reportRpcSuccess } = useRpcConnectivity()

  useEffect(() => {
    const unsubscribe = queryClient.getQueryCache().subscribe((event) => {
      if (event.type !== 'updated') return
      if (event.action.type === 'error') {
        reportRpcError(event.action.error)
      } else if (event.action.type === 'success') {
        reportRpcSuccess()
      }
    })

    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        void queryClient.invalidateQueries()
      }
    }

    window.addEventListener('pageshow', handlePageShow)
    return () => {
      unsubscribe()
      window.removeEventListener('pageshow', handlePageShow)
    }
  }, [queryClient, reportRpcError, reportRpcSuccess])

  return null
}

export type ProviderWrapper = (children: React.ReactNode) => React.ReactElement

/**
 * Composes an ordered outer-to-inner array of provider wrappers around
 * `children`, keeping the provider tree flat and easy to extend without
 * creating unstable wrapper component identities across re-renders.
 */
export function composeProviders(
  wrappers: readonly ProviderWrapper[],
  children: React.ReactNode
): React.ReactNode {
  return wrappers.reduceRight<React.ReactNode>((acc, wrap) => wrap(acc), children)
}

const TOAST_OPTIONS = {
  duration: 4000,
  // Styled from the same semantic CSS custom properties as the
  // rest of the app (globals.css), not hardcoded hex — these
  // resolve correctly in both themes via the inherited `.dark`
  // override, with no JS-side theme check and no hydration
  // mismatch (#67).
  style: {
    background: 'var(--color-card)',
    color: 'var(--color-card-foreground)',
    border: '1px solid var(--color-border)',
    borderRadius: '8px',
  },
  success: {
    iconTheme: {
      primary: 'var(--color-success)',
      secondary: 'var(--color-success-foreground)',
    },
  },
  error: {
    iconTheme: {
      primary: 'var(--color-destructive)',
      secondary: 'var(--color-destructive-foreground)',
    },
  },
} as const

export function Providers({ children, nonce }: { children: React.ReactNode; nonce?: string }) {
  const [queryClient] = useState(() => createQueryClient())

  const providers: ProviderWrapper[] = [
    (inner) => (
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem nonce={nonce}>
        {inner}
      </ThemeProvider>
    ),
    (inner) => <QueryClientProvider client={queryClient}>{inner}</QueryClientProvider>,
    (inner) => (
      <RpcConnectivityProvider onRecovered={() => void queryClient.invalidateQueries()}>
        <QueryLifecycleSync />
        {inner}
      </RpcConnectivityProvider>
    ),
    (inner) => <WalletProvider>{inner}</WalletProvider>,
  ]

  return composeProviders(
    providers,
    <>
      <SkipLink />
      <LiveAnnouncer />
      <Toaster position="top-right" toastOptions={TOAST_OPTIONS} />
      {children}
    </>
  )
}

export function createQueryClient() {
  return new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => {
        logger.error('Query failed', { queryKey: query.queryKey, error })
        // Subject to the member's error-reporting opt-in (#247) — see
        // src/lib/error-reporting.ts. `backend.ts`'s fetch helpers currently
        // swallow failed-response headers rather than surfacing them on the
        // thrown/returned error (see `get`/`patch` in src/lib/backend.ts),
        // so there's no `x-correlation-id` reliably available here yet —
        // this passes along whatever the error object does carry, and
        // reportError() will pick up a correlation id if one is present.
        reportError(error, { queryKey: query.queryKey })
        if (query.meta?.notifyOnError) {
          toast.error('Unable to refresh this data. Please try again.')
        }
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: QUERY_STALE_TIME_MS,
        refetchOnWindowFocus: true,
        retry: 0,
        // Central error-boundary policy. A query marked `meta.boundary` is
        // the primary data of its page, so its failure throws to the nearest
        // error boundary (a recoverable "couldn't load" screen). Everything
        // else degrades in place: the hook reports `isError` and the
        // consumer renders <LoadError> — never an empty state, which would be
        // indistinguishable from "there is nothing here".
        throwOnError: (_error, query) => query.meta?.boundary === true,
      },
    },
  })
}
