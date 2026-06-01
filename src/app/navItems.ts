/**
 * Primary navigation items, shared by AppNav and the CommandPalette.
 * Arabic labels are the accessible names (icons are decorative).
 */
import {
  BookOpen,
  Gauge,
  GitBranch,
  GraduationCap,
  LayoutDashboard,
  Stethoscope,
  Users,
  type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
}

export const NAV_ITEMS: readonly NavItem[] = [
  { to: '/overview', label: 'نظرة عامة', icon: LayoutDashboard },
  { to: '/measure', label: 'القياس', icon: Gauge },
  { to: '/chain', label: 'السند', icon: GitBranch },
  { to: '/narrators', label: 'الرواة', icon: Users },
  { to: '/illal', label: 'العلل', icon: Stethoscope },
  { to: '/quiz', label: 'الاختبار', icon: GraduationCap },
  { to: '/education', label: 'التعليم', icon: BookOpen },
]

/** Routes that show the contextual input rail. */
export const RAIL_ROUTES = new Set(['/overview', '/measure'])
