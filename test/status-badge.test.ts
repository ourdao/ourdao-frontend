import { describe, it, expect } from 'vitest'
import {
  getProposalStatusBadgeVariant,
  getStatusBadgeClasses,
  getStatusTone,
} from '@/components/ui/badge'

describe('Shared status badge mapping (#776)', () => {
  it('maps numeric proposal statuses to consistent semantic tones and light/dark classes', () => {
    expect(getStatusTone(0)).toBe('pending')
    expect(getStatusTone(1)).toBe('pending')
    expect(getStatusTone(2)).toBe('active')
    expect(getStatusTone(3)).toBe('success')
    expect(getStatusTone(4)).toBe('danger')
    expect(getStatusTone(5)).toBe('success')
    expect(getStatusTone(7)).toBe('warning')
    expect(getStatusTone(8)).toBe('neutral')
    expect(getStatusTone(9)).toBe('neutral')

    // Every non-neutral status includes explicit light and dark mode utility classes.
    for (const status of [0, 1, 2, 3, 4, 5, 7]) {
      const classes = getStatusBadgeClasses(status)
      expect(classes).toContain('bg-')
      expect(classes).toContain('text-')
      expect(classes).toContain('border-')
      expect(classes).toContain('dark:bg-')
      expect(classes).toContain('dark:text-')
    }
  })

  it('unifies semantic string statuses across loans, governance, and admin with numeric statuses', () => {
    expect(getStatusBadgeClasses('pending')).toBe(getStatusBadgeClasses(0))
    expect(getStatusBadgeClasses('changed')).toBe(getStatusBadgeClasses(1))
    expect(getStatusBadgeClasses('Active')).toBe(getStatusBadgeClasses(2))
    expect(getStatusBadgeClasses('approved')).toBe(getStatusBadgeClasses(3))
    expect(getStatusBadgeClasses('passed')).toBe(getStatusBadgeClasses(3))
    expect(getStatusBadgeClasses('Repaid')).toBe(getStatusBadgeClasses(3))
    expect(getStatusBadgeClasses('healthy')).toBe(getStatusBadgeClasses(3))
    expect(getStatusBadgeClasses('rejected')).toBe(getStatusBadgeClasses(4))
    expect(getStatusBadgeClasses('failed')).toBe(getStatusBadgeClasses(4))
    expect(getStatusBadgeClasses('Defaulted')).toBe(getStatusBadgeClasses(4))
    expect(getStatusBadgeClasses('paused')).toBe(getStatusBadgeClasses(4))
    expect(getStatusBadgeClasses('awaiting_funds')).toBe(getStatusBadgeClasses(7))
    expect(getStatusBadgeClasses('unknown')).toBe(getStatusBadgeClasses(99))
  })

  it('preserves governance Badge variants for numeric proposal statuses', () => {
    expect(getProposalStatusBadgeVariant(3)).toBe('default')
    expect(getProposalStatusBadgeVariant(5)).toBe('default')
    expect(getProposalStatusBadgeVariant(4)).toBe('destructive')
    expect(getProposalStatusBadgeVariant(7)).toBe('outline')
    expect(getProposalStatusBadgeVariant(1)).toBe('secondary')
    expect(getProposalStatusBadgeVariant(2)).toBe('secondary')
    expect(getProposalStatusBadgeVariant(8)).toBe('secondary')
  })
})
