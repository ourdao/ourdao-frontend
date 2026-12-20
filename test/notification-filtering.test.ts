import { describe, it, expect } from 'vitest'
import { filterAndSortNotifications, sortActivities } from '@/hooks/useNotifications'
import type { ActivityItem, NotificationData } from '@/lib/pushNotifications'

function makeNotification(overrides: Partial<NotificationData> & { id: string }): NotificationData {
  return {
    title: `Title ${overrides.id}`,
    message: `Message ${overrides.id}`,
    type: 'info',
    timestamp: new Date('2026-12-20T00:00:00Z'),
    read: false,
    ...overrides,
  }
}

function makeActivity(overrides: Partial<ActivityItem> & { id: string }): ActivityItem {
  return {
    type: 'loan',
    title: `Activity ${overrides.id}`,
    description: 'Event',
    timestamp: new Date('2026-12-20T00:00:00Z'),
    ...overrides,
  }
}

describe('filterAndSortNotifications (#777)', () => {
  const sample: NotificationData[] = [
    makeNotification({ id: 'old-read', read: true, timestamp: new Date('2026-12-18T10:00:00Z') }),
    makeNotification({
      id: 'mid-unread',
      read: false,
      timestamp: new Date('2026-12-19T10:00:00Z'),
    }),
    makeNotification({ id: 'new-read', read: true, timestamp: new Date('2026-12-20T10:00:00Z') }),
    makeNotification({
      id: 'old-unread',
      read: false,
      timestamp: new Date('2026-12-17T10:00:00Z'),
    }),
  ]

  it('returns all notifications sorted newest-first by default without mutating the input array', () => {
    const originalOrder = sample.map((n) => n.id)
    const result = filterAndSortNotifications(sample)

    expect(result.map((n) => n.id)).toEqual(['new-read', 'mid-unread', 'old-read', 'old-unread'])
    expect(sample.map((n) => n.id)).toEqual(originalOrder)
  })

  it('filters to unread notifications only while preserving newest-first sorting', () => {
    const result = filterAndSortNotifications(sample, { filter: 'unread' })

    expect(result.map((n) => n.id)).toEqual(['mid-unread', 'old-unread'])
    expect(result.every((n) => !n.read)).toBe(true)
  })

  it('supports oldest-first sorting combined with unread filtering', () => {
    const result = filterAndSortNotifications(sample, { filter: 'unread', sortOrder: 'oldest' })

    expect(result.map((n) => n.id)).toEqual(['old-unread', 'mid-unread'])
  })

  it('returns an empty list when all notifications are read and filter is unread', () => {
    const allRead = sample.map((n) => ({ ...n, read: true }))
    expect(filterAndSortNotifications(allRead, { filter: 'unread' })).toEqual([])
  })
})

describe('sortActivities (#777)', () => {
  const sample: ActivityItem[] = [
    makeActivity({ id: 'a', timestamp: new Date('2026-12-18T00:00:00Z') }),
    makeActivity({ id: 'b', timestamp: new Date('2026-12-20T00:00:00Z') }),
    makeActivity({ id: 'c', timestamp: new Date('2026-12-19T00:00:00Z') }),
  ]

  it('sorts activities newest-first by default without mutating input', () => {
    const original = sample.map((a) => a.id)
    expect(sortActivities(sample).map((a) => a.id)).toEqual(['b', 'c', 'a'])
    expect(sample.map((a) => a.id)).toEqual(original)
  })

  it('sorts activities oldest-first when requested', () => {
    expect(sortActivities(sample, 'oldest').map((a) => a.id)).toEqual(['a', 'c', 'b'])
  })
})
