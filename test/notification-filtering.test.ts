import { describe, expect, it } from 'vitest'
import type { ActivityItem, NotificationData } from '@/lib/pushNotifications'
import {
  filterAndSortNotifications,
  filterNotifications,
  sortActivities,
  sortNotifications,
} from '@/lib/notification-utils'

const notification = (
  id: string,
  options: { read?: boolean; timestamp?: string } = {}
): NotificationData => ({
  id,
  title: `Notification ${id}`,
  message: 'Message',
  type: 'info',
  timestamp: new Date(options.timestamp ?? '2026-01-01T00:00:00.000Z'),
  read: options.read ?? false,
})

const activity = (id: string, timestamp: string): ActivityItem => ({
  id,
  type: 'loan',
  title: `Activity ${id}`,
  description: 'Description',
  timestamp: new Date(timestamp),
})

describe('notification filtering and sorting', () => {
  it('returns all notifications for the all filter', () => {
    const items = [notification('1'), notification('2', { read: true })]
    expect(filterNotifications(items, 'all').map((n) => n.id)).toEqual(['1', '2'])
  })

  it('returns only unread notifications for the unread filter', () => {
    const items = [
      notification('1'),
      notification('2', { read: true }),
      notification('3'),
    ]
    expect(filterNotifications(items, 'unread').map((n) => n.id)).toEqual(['1', '3'])
  })

  it('sorts notifications by timestamp without mutating the input', () => {
    const items = [
      notification('old', { timestamp: '2026-01-01T00:00:00.000Z' }),
      notification('new', { timestamp: '2026-01-03T00:00:00.000Z' }),
      notification('mid', { timestamp: '2026-01-02T00:00:00.000Z' }),
    ]

    expect(sortNotifications(items).map((n) => n.id)).toEqual(['new', 'mid', 'old'])
    expect(sortNotifications(items, 'oldest').map((n) => n.id)).toEqual(['old', 'mid', 'new'])
    expect(items.map((n) => n.id)).toEqual(['old', 'new', 'mid'])
  })

  it('filters then sorts notifications', () => {
    const items = [
      notification('old-read', { read: true, timestamp: '2026-01-03T00:00:00.000Z' }),
      notification('old-unread', { timestamp: '2026-01-01T00:00:00.000Z' }),
      notification('new-unread', { timestamp: '2026-01-02T00:00:00.000Z' }),
    ]

    expect(
      filterAndSortNotifications(items, { filter: 'unread' }).map((n) => n.id)
    ).toEqual(['new-unread', 'old-unread'])
    expect(
      filterAndSortNotifications(items, { filter: 'all', sortOrder: 'oldest' }).map(
        (n) => n.id
      )
    ).toEqual(['old-unread', 'new-unread', 'old-read'])
  })

  it('sorts activities by timestamp without mutating the input', () => {
    const items = [
      activity('old', '2026-01-01T00:00:00.000Z'),
      activity('new', '2026-01-03T00:00:00.000Z'),
      activity('mid', '2026-01-02T00:00:00.000Z'),
    ]

    expect(sortActivities(items).map((a) => a.id)).toEqual(['new', 'mid', 'old'])
    expect(sortActivities(items, 'oldest').map((a) => a.id)).toEqual(['old', 'mid', 'new'])
    expect(items.map((a) => a.id)).toEqual(['old', 'new', 'mid'])
  })
})
