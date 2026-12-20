import type { ActivityItem, NotificationData } from '@/lib/pushNotifications'

export type NotificationFilter = 'all' | 'unread'
export type NotificationSortOrder = 'newest' | 'oldest'

function compareTimestamps(
  a: { timestamp: Date },
  b: { timestamp: Date },
  order: NotificationSortOrder
): number {
  const diff = a.timestamp.getTime() - b.timestamp.getTime()
  return order === 'oldest' ? diff : -diff
}

/**
 * Pure notification filtering for the notification center.
 */
export function filterNotifications(
  notifications: NotificationData[],
  filter: NotificationFilter
): NotificationData[] {
  return notifications.filter((notification) => filter === 'all' || !notification.read)
}

/**
 * Pure, non-mutating notification sorting by timestamp.
 */
export function sortNotifications(
  notifications: NotificationData[],
  sortOrder: NotificationSortOrder = 'newest'
): NotificationData[] {
  return [...notifications].sort((a, b) => compareTimestamps(a, b, sortOrder))
}

export function filterAndSortNotifications(
  notifications: NotificationData[],
  options: { filter?: NotificationFilter; sortOrder?: NotificationSortOrder } = {}
): NotificationData[] {
  const { filter = 'all', sortOrder = 'newest' } = options
  return sortNotifications(filterNotifications(notifications, filter), sortOrder)
}

/**
 * Pure, non-mutating activity-feed sorting by timestamp.
 */
export function sortActivities(
  activities: ActivityItem[],
  sortOrder: NotificationSortOrder = 'newest'
): ActivityItem[] {
  return [...activities].sort((a, b) => compareTimestamps(a, b, sortOrder))
}
