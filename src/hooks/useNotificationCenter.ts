'use client'

import { useEffect, useMemo, useState } from 'react'
import { useActivityFeed, useAutoNotifications } from '@/hooks/useNotifications'
import { usePushNotifications } from '@/lib/pushNotifications'
import {
  filterAndSortNotifications,
  sortActivities,
  type NotificationFilter,
  type NotificationSortOrder,
} from '@/lib/notification-utils'

interface UseNotificationCenterOptions {
  activityLimit?: number
  initialFilter?: NotificationFilter
  sortOrder?: NotificationSortOrder
}

/**
 * Composes the notification data sources, filtering, sorting, and auto-listen
 * lifecycle for NotificationCenter so the component stays focused on rendering.
 */
export function useNotificationCenter({
  activityLimit = 50,
  initialFilter = 'all',
  sortOrder = 'newest',
}: UseNotificationCenterOptions = {}) {
  const [filter, setFilter] = useState<NotificationFilter>(initialFilter)

  const notificationsState = useAutoNotifications()
  const activityState = useActivityFeed(activityLimit)
  const pushState = usePushNotifications()

  const { isListening, autoNotifyEnabled, startListening } = notificationsState

  useEffect(() => {
    if (!isListening && autoNotifyEnabled) {
      startListening()
    }
  }, [isListening, autoNotifyEnabled, startListening])

  const filteredNotifications = useMemo(
    () => filterAndSortNotifications(notificationsState.notifications, { filter, sortOrder }),
    [notificationsState.notifications, filter, sortOrder]
  )

  const activities = useMemo(
    () => sortActivities(activityState.activities, sortOrder),
    [activityState.activities, sortOrder]
  )

  return {
    notificationsError: notificationsState.isError,
    refetchNotifications: notificationsState.refetch,
    unreadCount: notificationsState.unreadCount,
    markAsRead: notificationsState.markAsRead,
    markAllAsRead: notificationsState.markAllAsRead,
    removeNotification: notificationsState.removeNotification,
    clearAllNotifications: notificationsState.clearAllNotifications,
    requestPermission: notificationsState.requestPermission,
    enableAutoNotifications: notificationsState.enableAutoNotifications,
    disableAutoNotifications: notificationsState.disableAutoNotifications,
    autoNotifyEnabled,
    startListening,
    stopListening: notificationsState.stopListening,
    isListening,
    activities,
    activityError: activityState.isError,
    refetchActivity: activityState.refetch,
    supported: pushState.supported,
    permission: pushState.permission,
    filter,
    setFilter,
    filteredNotifications,
  }
}
