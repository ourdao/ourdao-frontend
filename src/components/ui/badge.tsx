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

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />
}

type BadgeVariant = VariantProps<typeof badgeVariants>['variant']

/**
 * Shared proposal-status → Badge variant for loans, governance, and admin (#776).
 * One mapping so "pending / approved / rejected" never disagree across pages.
 */
export function statusToBadgeVariant(status: number): BadgeVariant {
  if (status === 3 || status === 5) return 'default' // Approved, Executed
  if (status === 4) return 'destructive' // Rejected
  if (status === PROPOSAL_STATUS_AWAITING_FUNDS) return 'outline'
  return 'secondary'
}

/**
 * Shared status → pill classes (light + dark) for the rounded status chips
 * on the loans list/detail. Same semantic states as {@link statusToBadgeVariant}.
 */
export function statusToBadgeClasses(status: number): string {
  switch (status) {
    case 1: // In Editing
      return 'text-yellow-600 bg-yellow-50 border-yellow-200 dark:text-yellow-400 dark:bg-yellow-950/30 dark:border-yellow-900'
    case 2: // In Voting
      return 'text-blue-600 bg-blue-50 border-blue-200 dark:text-blue-400 dark:bg-blue-950/30 dark:border-blue-900'
    case 3: // Approved
      return 'text-green-600 bg-green-50 border-green-200 dark:text-green-400 dark:bg-green-950/30 dark:border-green-900'
    case 4: // Rejected
      return 'text-red-600 bg-red-50 border-red-200 dark:text-red-400 dark:bg-red-950/30 dark:border-red-900'
    case PROPOSAL_STATUS_AWAITING_FUNDS:
      return 'text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-300 dark:bg-amber-950/30 dark:border-amber-900'
    default:
      return 'text-muted-foreground bg-muted border-border'
  }
}

export { Badge, badgeVariants }
