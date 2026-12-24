import {
  ArrowRightLeft,
  BedDouble,
  BellRing,
  Building2,
  CalendarClock,
  CalendarDays,
  ChartNoAxesCombined,
  FileCheck2,
  FileSpreadsheet,
  HandCoins,
  Megaphone,
  PhoneIncoming,
  Receipt,
  ShieldCheck,
  Timer,
  TrendingUp,
  UserCog,
  Users,
  Wallet,
  Wrench,
  Zap,
  type LucideIcon,
} from 'lucide-react';

/** Icon per feature slug (src/content/features). */
export const FEATURE_ICONS: Record<string, LucideIcon> = {
  'bed-occupancy-map': BedDouble,
  'tenant-management': Users,
  'room-bed-transfer': ArrowRightLeft,
  'move-out-notice': CalendarClock,
  'tenant-documents': FileCheck2,
  'guest-short-stays': CalendarDays,
  'bulk-import-export': FileSpreadsheet,
  'rent-bills': Receipt,
  'part-payments-receipts': Wallet,
  'electricity-billing': Zap,
  'late-fees': Timer,
  'security-deposits': ShieldCheck,
  'whatsapp-rent-reminders': BellRing,
  'enquiry-tracker': PhoneIncoming,
  'maintenance-tickets': Wrench,
  'broadcast-notices': Megaphone,
  'staff-salary': HandCoins,
  'expenses-profit': TrendingUp,
  'multiple-properties': Building2,
  'caretaker-login': UserCog,
  reports: ChartNoAxesCombined,
};

export function FeatureIcon({ slug, size = 20 }: { slug: string; size?: number }) {
  const Icon = FEATURE_ICONS[slug] ?? BedDouble;
  return <Icon size={size} aria-hidden="true" />;
}
