// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, waitFor, act } from '@testing-library/react'
import { QueryClientProvider, focusManager } from '@tanstack/react-query'
import { createQueryClient } from '@/components/providers'
import { queryKeys } from '@/lib/query-keys'
import { SLOW_STATS_STALE_TIME_MS } from '@/constants'

const mocks = vi.hoisted(() => ({
  getTotalMembers: vi.fn(),
  getActiveMembers: vi.fn(),
  getConsensusThreshold: vi.fn(),
  getTreasuryBalance: vi.fn(),
  getLoanPolicy: vi.fn(),
  isPaused: vi.fn(),
  getStats: vi.fn(),
  getEvents: vi.fn(),
}))

vi.mock('@/lib/stellar', () => ({
  CONTRACT_ID: 'CTEST',
  isContractConfigured: () => true,
}))

vi.mock('@/lib/dao-client', () => ({
  daoRead: {
    getTotalMembers: mocks.getTotalMembers,
    getActiveMembers: mocks.getActiveMembers,
    getConsensusThreshold: mocks.getConsensusThreshold,
    getTreasuryBalance: mocks.getTreasuryBalance,
    getLoanPolicy: mocks.getLoanPolicy,
    isPaused: mocks.isPaused,
  },
}))

vi.mock('@/lib/backend-config', () => ({
  isBackendConfigured: () => true,
}))

vi.mock('@/lib/backend', () => ({
  backend: {
    getStats: mocks.getStats,
    getEvents: mocks.getEvents,
  },
}))

import { useDAOStats, useDAOEvents } from '@/hooks/dao/reads'

describe('Dashboard stat query focus-refetch policy (#775)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.getTotalMembers.mockResolvedValue(42)
    mocks.getActiveMembers.mockResolvedValue(30)
    mocks.getConsensusThreshold.mockResolvedValue(60)
    mocks.getTreasuryBalance.mockResolvedValue(1000n)
    mocks.getLoanPolicy.mockResolvedValue({
      membership_contribution: 100n,
      max_loan_to_treasury_ratio: 50,
    })
    mocks.isPaused.mockResolvedValue(false)
    mocks.getStats.mockResolvedValue({
      totalLoans: 12,
      activeLoans: 4,
      totalStaked: '5000',
      indexerStale: false,
      lastIndexedLedger: 12345,
      quarantinedEvents: 0,
      secondsSinceUpdate: 5,
      interestCollected: '100',
      principalLent: '2000',
      principalRepaid: '1500',
      valueDefaulted: '0',
      defaultedLoans: 0,
      totalDefaultedValue: '0',
    })
    mocks.getEvents.mockResolvedValue([])
  })

  afterEach(() => {
    focusManager.setFocused(undefined)
  })

  it('does not refetch slow dashboard stat queries on window focus even when stale, while explicit invalidation still refreshes', async () => {
    const queryClient = createQueryClient()
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )

    const { result } = renderHook(() => useDAOStats(), { wrapper })

    await waitFor(() => {
      expect(result.current.totalMembers).toBe(42)
      expect(result.current.totalLoans).toBe(12)
    })

    expect(mocks.getTotalMembers).toHaveBeenCalledTimes(1)
    expect(mocks.getStats).toHaveBeenCalledTimes(1)

    // Verify staleTime is configured to the longer slow-stats window.
    const contractQuery = queryClient.getQueryCache().find({ queryKey: queryKeys.daoStats() })
    const backendQuery = queryClient.getQueryCache().find({ queryKey: queryKeys.daoStatsBackend() })
    expect(contractQuery?.options.staleTime).toBe(SLOW_STATS_STALE_TIME_MS)
    expect(backendQuery?.options.staleTime).toBe(SLOW_STATS_STALE_TIME_MS)

    // Even if manually marked stale, switching tabs back and forth must NOT trigger refetches.
    act(() => {
      queryClient.setQueryDefaults(queryKeys.daoStats(), { staleTime: SLOW_STATS_STALE_TIME_MS })
      focusManager.setFocused(false)
      focusManager.setFocused(true)
      focusManager.setFocused(false)
      focusManager.setFocused(true)
    })

    await new Promise((r) => setTimeout(r, 30))
    expect(mocks.getTotalMembers).toHaveBeenCalledTimes(1)
    expect(mocks.getStats).toHaveBeenCalledTimes(1)

    // Explicit invalidation (e.g. after a write mutation) still refetches immediately.
    mocks.getTotalMembers.mockResolvedValueOnce(43)
    await act(async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.daoStats() })
    })

    await waitFor(() => {
      expect(result.current.totalMembers).toBe(43)
    })
    expect(mocks.getTotalMembers).toHaveBeenCalledTimes(2)
  })

  it('keeps default refetchOnWindowFocus enabled for fast-changing queries like useDAOEvents', async () => {
    const queryClient = createQueryClient()
    // Make default staleTime 0 in this test to exercise window-focus refetch on fast queries.
    queryClient.setDefaultOptions({
      queries: {
        ...queryClient.getDefaultOptions().queries,
        staleTime: 0,
      },
    })
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )

    renderHook(() => useDAOEvents(), { wrapper })

    await waitFor(() => {
      expect(mocks.getEvents).toHaveBeenCalledTimes(1)
    })

    act(() => {
      focusManager.setFocused(false)
      focusManager.setFocused(true)
    })

    await waitFor(() => {
      expect(mocks.getEvents).toHaveBeenCalledTimes(2)
    })
  })
})
