// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { QueryClientProvider } from '@tanstack/react-query'
import { createQueryClient } from '@/components/providers'
import { queryKeys } from '@/lib/query-keys'

const mocks = vi.hoisted(() => ({
  getLoanProposal: vi.fn(),
  getLoan: vi.fn(),
  hasVoted: vi.fn(),
}))

vi.mock('@/lib/stellar', () => ({
  CONTRACT_ID: 'CTEST',
  isContractConfigured: () => true,
}))

vi.mock('@/lib/dao-client', () => ({
  daoRead: {
    getLoanProposal: mocks.getLoanProposal,
    getLoan: mocks.getLoan,
    hasVoted: mocks.hasVoted,
  },
}))

vi.mock('@/lib/wallet', () => ({
  useWallet: () => ({ address: null }),
}))

import {
  LOAN_DETAIL_PREFETCH_DELAY_MS,
  prefetchLoanDetail,
  useLoanProposal,
  usePrefetchLoanDetail,
} from '@/hooks/dao/proposal-reads'

const RAW_PROPOSAL = {
  id: 7,
  borrower: 'GALICE00000000000000000000000000000000000000000000000000',
  amount: 5000n,
  interest_rate: 500,
  duration_days: 30,
  purpose: 'Working capital',
  document_hash: '',
  status: 3,
  votes_for: 4,
  votes_against: 1,
  creation_time: 1_700_000_000,
  voting_end_time: 1_700_100_000,
}

const RAW_LOAN = {
  id: 7,
  borrower: 'GALICE00000000000000000000000000000000000000000000000000',
  principal: 5000n,
  interest_rate: 500,
  start_time: 1_700_100_000,
  due_date: 1_702_692_000,
  repaid_amount: 0n,
  status: 0,
}

describe('Loan detail hover/focus prefetching (#774)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.getLoanProposal.mockResolvedValue(RAW_PROPOSAL)
    mocks.getLoan.mockResolvedValue(RAW_LOAN)
    mocks.hasVoted.mockResolvedValue(false)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('triggers prefetch only after hovering past the threshold and cancels on early mouse leave', async () => {
    vi.useFakeTimers()
    const queryClient = createQueryClient()
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )

    const { result } = renderHook(() => usePrefetchLoanDetail(), { wrapper })

    // Brief hover cancelled before threshold -> no prefetch
    act(() => {
      result.current.schedulePrefetch(7)
      vi.advanceTimersByTime(LOAN_DETAIL_PREFETCH_DELAY_MS - 20)
      result.current.cancelPrefetch()
      vi.advanceTimersByTime(LOAN_DETAIL_PREFETCH_DELAY_MS)
    })
    expect(mocks.getLoanProposal).not.toHaveBeenCalled()

    // Sustained hover past threshold -> prefetches proposal (and loan when approved)
    await act(async () => {
      result.current.schedulePrefetch(7, { isApproved: true })
      vi.advanceTimersByTime(LOAN_DETAIL_PREFETCH_DELAY_MS)
      await Promise.resolve()
    })

    expect(mocks.getLoanProposal).toHaveBeenCalledWith(7)
    expect(mocks.getLoan).toHaveBeenCalledWith(7)
    expect(queryClient.getQueryData(queryKeys.loanProposal(7))).toEqual(RAW_PROPOSAL)
    expect(queryClient.getQueryData(queryKeys.loan(7))).toBeDefined()
  })

  it('triggers immediate prefetch on focus via prefetchNow', async () => {
    const queryClient = createQueryClient()
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )

    const { result } = renderHook(() => usePrefetchLoanDetail(), { wrapper })

    await act(async () => {
      result.current.prefetchNow(7, { isApproved: false })
      await Promise.resolve()
    })

    expect(mocks.getLoanProposal).toHaveBeenCalledWith(7)
    expect(mocks.getLoan).not.toHaveBeenCalled()
  })

  it('serves cached loan proposal immediately without a loading flash after prefetch completes', async () => {
    const queryClient = createQueryClient()
    await prefetchLoanDetail(queryClient, 7, { isApproved: false })

    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )

    const { result } = renderHook(() => useLoanProposal(7), { wrapper })

    expect(result.current.isLoading).toBe(false)
    expect(result.current.proposal?.id).toBe(7)
    expect(result.current.proposal?.amount).toBe(5000n)
  })
})
