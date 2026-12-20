import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/lib/utils'
import { PROPOSAL_STATUS_AWAITING_FUNDS } from '@/constants'

const badgeVariants = cva(
  'inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-primary text-primary-foreground shadow hover:bg-primary/80',
        secondary:
          'border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80',
        destructive:
          'border-transparent bg-destructive text-destructive-foreground shadow hover:bg-destructive/80',
        outline: 'text-foreground',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
)

export type StatusTone = 'pending' | 'active' | 'success' | 'danger' | 'warning' | 'neutral'

const STATUS_TONE_CLASSES: Record<StatusTone, string> = {
  pending:
    'text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-300 dark:bg-amber-950/30 dark:border-amber-900',
  active:
    'text-blue-700 bg-blue-50 border-blue-200 dark:text-blue-300 dark:bg-blue-950/30 dark:border-blue-900',
  success:
    'text-green-700 bg-green-50 border-green-200 dark:text-green-300 dark:bg-green-950/30 dark:border-green-900',
  danger:
    'text-red-700 bg-red-50 border-red-200 dark:text-red-300 dark:bg-red-950/30 dark:border-red-900',
  warning:
    'text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-300 dark:bg-amber-950/30 dark:border-amber-900',
  neutral: 'text-muted-foreground bg-muted border-border',
}

/**
 * Shared semantic tone mapping for proposal codes and loan/governance/admin
 * status strings (#776), unifying light- and dark-mode badge colors across pages.
 */
export function getStatusTone(status: number | string): StatusTone {
  if (typeof status === 'number') {
    switch (status) {
      case 0: // PENDING
      case 1: // IN_EDITING
        return 'pending'
      case 2: // IN_VOTING
        return 'active'
      case 3: // APPROVED
      case 5: // EXECUTED
        return 'success'
      case 4: // REJECTED
        return 'danger'
      case PROPOSAL_STATUS_AWAITING_FUNDS: // 7 - AWAITING_FUNDS
        return 'warning'
      default:
        return 'neutral'
    }
  }

  switch (status.trim().toLowerCase()) {
    case 'pending':
    case 'in_editing':
    case 'in editing':
    case 'changed':
      return 'pending'
    case 'awaiting_funds':
    case 'awaiting funds':
    case 'warning':
      return 'warning'
    case 'in_voting':
    case 'in voting':
    case 'voting':
    case 'active':
      return 'active'
    case 'approved':
    case 'passed':
    case 'executed':
    case 'repaid':
    case 'operational':
    case 'healthy':
      return 'success'
    case 'rejected':
    case 'failed':
    case 'defaulted':
    case 'paused':
      return 'danger'
    default:
      return 'neutral'
  }
}

/**
 * Shared Tailwind light/dark color classes for status pills across loans,
 * governance, and admin views (#776).
 */
export function getStatusBadgeClasses(status: number | string): string {
  return STATUS_TONE_CLASSES[getStatusTone(status)]
}

/** Maps a numeric proposal status to a `Badge` component variant. */
export function getProposalStatusBadgeVariant(
  status: number
): NonNullable<VariantProps<typeof badgeVariants>['variant']> {
  if (status === 3 || status === 5) return 'default'
  if (status === 4) return 'destructive'
  if (status === PROPOSAL_STATUS_AWAITING_FUNDS) return 'outline'
  return 'secondary'
}

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge, badgeVariants }
