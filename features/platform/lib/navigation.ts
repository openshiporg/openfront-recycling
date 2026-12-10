import { Banknote, BarChart3, Boxes, Building2, Landmark, Scale, ShieldCheck, Tags, Truck, UserRound, Warehouse, Handshake, Route, Wrench } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

/**
 * Staff screens (dissertation §9). Hrefs are relative to the dashboard basePath. An item shows when
 * the signed-in role has any of its flags; the server checks the same flags on every read and command.
 */
export interface PlatformNavItem {
  title: string
  href: string
  description: string
  icon: LucideIcon
  flags: string[]
}

export const platformNavItems: PlatformNavItem[] = [
  {
    title: 'Scale house',
    href: '/platform/scale-house',
    description: 'Open tickets, weigh, grade, check compliance and complete.',
    icon: Scale,
    flags: ['canManageTickets', 'canGradeTickets', 'canPaySellers'],
  },
  {
    title: 'Cashier',
    href: '/platform/cashier',
    description: 'Payout queue, cash drawers, collections and the check register.',
    icon: Banknote,
    flags: ['canPaySellers', 'canManageCashDrawers', 'canManageFinance'],
  },
  {
    title: 'Pricing',
    href: '/platform/pricing',
    description: 'Yard boards, customer tiers and contract lists; publish dated prices.',
    icon: Tags,
    flags: ['canManagePricing'],
  },
  {
    title: 'Materials',
    href: '/platform/materials',
    description: 'Categories and materials, photos, preparation tips and rules per profile.',
    icon: Boxes,
    flags: ['canManageMaterials', 'canManageCompliance'],
  },
  {
    title: 'Sellers',
    href: '/platform/sellers',
    description: 'Find walk-in sellers by name, ID, phone or plate; ID, vehicles, tickets, payouts and status.',
    icon: UserRound,
    flags: ['canManageSellers', 'canManageTickets', 'canManageCompliance'],
  },
  {
    title: 'Accounts',
    href: '/platform/accounts',
    description: 'Applications, commercial accounts, contacts, sites, terms, charges, settlements and invoices.',
    icon: Building2,
    flags: ['canManageAccounts', 'canManageFinance', 'canManageSales'],
  },
  {
    title: 'Inventory',
    href: '/platform/inventory',
    description: 'Stock by material with average cost, tags, regrades, processing, transfers and corrections.',
    icon: Warehouse,
    flags: ['canManageInventory', 'canGradeTickets', 'canManageSales', 'canViewReports'],
  },
  {
    title: 'Sales',
    href: '/platform/sales',
    description: 'Listings, buyer offers, sales orders, shipments and claims.',
    icon: Handshake,
    flags: ['canManageSales'],
  },
  {
    title: 'Dispatch',
    href: '/platform/dispatch',
    description: 'Pickup and container requests, the day board, containers and trucks.',
    icon: Truck,
    flags: ['canManageDispatch'],
  },
  {
    title: 'My jobs',
    href: '/platform/driver',
    description: 'A driver’s jobs for the day: start, arrive, complete or fail.',
    icon: Route,
    flags: ['canDriveJobs'],
  },
  {
    title: 'Compliance',
    href: '/platform/compliance',
    description: 'Holds, the do-not-buy list, daily police reports, ticket lookup and the audit log.',
    icon: ShieldCheck,
    flags: ['canManageCompliance'],
  },
  {
    title: 'Finance',
    href: '/platform/finance',
    description: 'Approve and pay settlements, invoices, payments received and refunds.',
    icon: Landmark,
    flags: ['canManageFinance'],
  },
  {
    title: 'Numbers',
    href: '/platform/numbers',
    description: 'Bought, paid out, shipped and collected for any range of days.',
    icon: BarChart3,
    flags: ['canViewReports'],
  },
  {
    title: 'Set up',
    href: '/platform/setup',
    description: 'Set up the business, its yards, materials, prices, rules and roles.',
    icon: Wrench,
    flags: ['canManageOnboarding'],
  },
]

export type NavRole = Record<string, boolean | null | undefined> | null | undefined

export function visibleNavItems(role: NavRole, basePath = '/dashboard') {
  if (!role || role.canAccessDashboard === false) return []
  return platformNavItems
    .filter((item) => item.flags.some((flag) => role[flag]))
    .map((item) => ({ ...item, href: `${basePath}${item.href}` }))
}
