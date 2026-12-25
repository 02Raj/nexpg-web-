'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/providers/AuthProvider';
import { useBuilding } from '@/providers/BuildingProvider';
import { formatBuildingLocation } from '@/lib/locations';
import { isPlatformAdminEmail } from '@/lib/platform-admin';
import { LayoutDashboard, BedDouble, MessageSquare, Receipt, Settings, Menu, X, Users, ChartNoAxesCombined, Wrench, CalendarDays, Upload, Wallet, UserCog, Lock, PhoneIncoming, HandCoins } from 'lucide-react';
import { EmptyState } from '@/components/EmptyState';
import { fetchMyFeedback } from '@/api/feedback';
import { keys } from '@/lib/query';
import { unseenReplies } from '@nexpg/shared/feedback';
import { useQuery } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import styles from './console-shell.module.css';

type NavItem = {
  href: string;
  label: string;
  desc: string;
  icon: typeof LayoutDashboard;
  /** Shown in the phone bottom bar (max 5 per role). */
  mobile: boolean;
  /** Visible to caretakers too. Everything else is owner-only. */
  staff?: boolean;
  caretakerMobile?: boolean;
};

const NAV: NavItem[] = [
  { href: '/dashboard', label: 'Dashboard', desc: 'Business overview', icon: LayoutDashboard, mobile: true, staff: true, caretakerMobile: true },
  { href: '/beds', label: 'Rooms & beds', desc: 'Live occupancy map', icon: BedDouble, mobile: true, staff: true, caretakerMobile: true },
  { href: '/tenants', label: 'Tenants', desc: 'Check-in & check-out', icon: Users, mobile: false, staff: true, caretakerMobile: true },
  { href: '/enquiries', label: 'Enquiries', desc: 'Calls, visits & new leads', icon: PhoneIncoming, mobile: false, staff: true, caretakerMobile: true },
  { href: '/bills', label: 'Payments', desc: 'Invoices & collections', icon: Receipt, mobile: true },
  { href: '/expenses', label: 'Expenses', desc: 'Spend & monthly profit', icon: Wallet, mobile: true },
  { href: '/staff', label: 'Staff & salary', desc: 'Cook, cleaner, guard pay', icon: HandCoins, mobile: false },
  { href: '/reports', label: 'Reports', desc: 'Revenue & occupancy', icon: ChartNoAxesCombined, mobile: false },
  { href: '/tickets', label: 'Maintenance', desc: 'Repair & complaint tickets', icon: Wrench, mobile: false, staff: true, caretakerMobile: true },
  { href: '/guests', label: 'Guest stays', desc: 'Short-stay bookings', icon: CalendarDays, mobile: false, staff: true },
  { href: '/team', label: 'Caretakers', desc: 'Staff logins & access', icon: UserCog, mobile: false },
  { href: '/tools', label: 'Import & export', desc: 'Tenant CSV tools', icon: Upload, mobile: false },
  { href: '/more', label: 'Settings', desc: 'Property, late fees, account', icon: Settings, mobile: true },
  { href: '/feedback', label: 'Feedback', desc: 'Bug or idea', icon: MessageSquare, mobile: false, staff: true },
];

/** Pages a caretaker can open; everything else in the console is owner-only. */
const CARETAKER_PATHS = ['/dashboard', '/beds', '/tenants', '/tenant/', '/enquiries', '/tickets', '/guests', '/feedback'];

export function caretakerCanOpen(pathname: string) {
  return CARETAKER_PATHS.some((p) => pathname === p || pathname.startsWith(p.endsWith('/') ? p : `${p}/`));
}

function pageMeta(pathname: string, buildingName?: string) {
  if (pathname.startsWith('/dashboard')) {
    return { kicker: 'Dashboard', title: buildingName || 'Dashboard', showActions: true };
  }
  if (pathname.startsWith('/beds')) {
    return { kicker: 'Beds', title: 'Bed occupancy', showActions: true };
  }
  if (pathname.startsWith('/bills')) {
    return { kicker: 'Payments', title: 'Invoices & collections', showActions: true };
  }
  if (pathname.startsWith('/tenants')) {
    return { kicker: 'People', title: 'Tenant management', showActions: true };
  }
  if (pathname.startsWith('/reports')) {
    return { kicker: 'Insights', title: 'Financial reports', showActions: true };
  }
  if (pathname.startsWith('/tickets')) return { kicker: 'Operations', title: 'Maintenance requests', showActions: true };
  if (pathname.startsWith('/enquiries')) return { kicker: 'Leads', title: 'Enquiries & visits', showActions: true };
  if (pathname.startsWith('/staff')) return { kicker: 'Team', title: 'Staff & salary', showActions: false };
  if (pathname.startsWith('/expenses')) return { kicker: 'Money', title: 'Expenses & profit', showActions: false };
  if (pathname.startsWith('/team')) return { kicker: 'Team', title: 'Caretaker logins', showActions: false };
  if (pathname.startsWith('/guests')) return { kicker: 'Revenue', title: 'Guest & short stays', showActions: true };
  if (pathname.startsWith('/tools')) return { kicker: 'Tools', title: 'Import & export', showActions: true };
  if (pathname.startsWith('/more')) {
    return { kicker: 'Settings', title: 'Property settings', showActions: true };
  }
  if (pathname.startsWith('/feedback')) {
    return { kicker: 'Feedback', title: 'Help us improve', showActions: false };
  }
  if (pathname.startsWith('/tenant/new')) {
    return { kicker: 'Tenant', title: 'Add tenant', showActions: false };
  }
  if (pathname.startsWith('/tenant/many')) {
    return { kicker: 'Tenants', title: 'Add many tenants', showActions: false };
  }
  if (pathname.startsWith('/tenant/')) {
    return { kicker: 'Tenant', title: 'Tenant profile', showActions: false };
  }
  if (pathname.startsWith('/setup/building')) {
    return { kicker: 'Setup · Step 1', title: 'Add property', showActions: false };
  }
  if (pathname.startsWith('/setup/rooms')) {
    return { kicker: 'Setup · Step 2', title: 'Add rooms', showActions: false };
  }
  return { kicker: 'RunMyPG', title: 'Console', showActions: true };
}

export function ConsoleShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? '/';
  const router = useRouter();
  const { user, signOut } = useAuth();
  const { building, buildings, selectBuilding, showSwitcher, isOwner } = useBuilding();
  const nav = isOwner ? NAV : NAV.filter((item) => item.staff);
  const bottomNav = isOwner ? NAV.filter((item) => item.mobile) : NAV.filter((item) => item.caretakerMobile);
  const blocked = !isOwner && !caretakerCanOpen(pathname);
  const [mobileOpen, setMobileOpen] = useState(false);
  const myFeedback = useQuery({ queryKey: keys.myFeedback, queryFn: fetchMyFeedback, enabled: Boolean(user) });
  const feedbackReplies = unseenReplies(myFeedback.data ?? []);

  // Close sidebar on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Prevent body scroll when mobile sidebar is open
  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  const meta = pageMeta(pathname, building?.name);
  const showPlatformAdmin = isPlatformAdminEmail(user?.email);

  return (
    <div className={styles.root}>
      {/* Mobile header bar */}
      <div className={styles.mobileHeader}>
        <button
          type="button"
          className={styles.hamburger}
          onClick={() => setMobileOpen(true)}
          aria-label="Open menu"
        >
          <Menu size={22} />
        </button>
        <Link href="/dashboard" className={styles.mobileHeaderBrand}>
          {building?.logo_url ? (
            <img
              src={building.logo_url}
              alt="Logo"
              style={{ width: 26, height: 26, borderRadius: 6, objectFit: 'cover', flexShrink: 0 }}
            />
          ) : (
            <span className={styles.brandMark}>R</span>
          )}
          <span className={styles.mobileHeaderText}>
            <strong>{meta.title}</strong>
            <small>{building?.name ?? 'RunMyPG'}</small>
          </span>
        </Link>
        {meta.showActions ? (
          <div className={styles.mobileHeaderActions}>
            <button type="button" className={styles.mobileActionBtn} onClick={() => router.push('/tenant/new')}>
              + Tenant
            </button>
          </div>
        ) : null}
      </div>

      {/* Overlay for mobile sidebar */}
      <div
        className={[styles.overlay, mobileOpen ? styles.overlayVisible : ''].filter(Boolean).join(' ')}
        onClick={() => setMobileOpen(false)}
        aria-hidden="true"
      />

      {/* Sidebar */}
      <aside className={[styles.sidebar, mobileOpen ? styles.sidebarOpen : ''].filter(Boolean).join(' ')}>
        <div className={styles.sidebarTop}>
          {/* Close button visible only on mobile when open */}
          {mobileOpen && (
            <button
              type="button"
              className={styles.hamburger}
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
              style={{ position: 'absolute', top: 16, right: 12, color: 'var(--paper)' }}
            >
              <X size={20} />
            </button>
          )}
          <Link href="/dashboard" className={styles.brand}>
            {building?.logo_url ? (
              <img
                src={building.logo_url}
                alt="Logo"
                style={{ width: 28, height: 28, borderRadius: 6, objectFit: 'cover', flexShrink: 0 }}
              />
            ) : (
              <span className={styles.brandMark}>R</span>
            )}
            <span>
              <strong>RunMyPG</strong>
              <small>{isOwner ? 'Owner console' : 'Caretaker access'}</small>
            </span>
          </Link>

          {building ? (
            <div className={styles.property}>
              <p className={styles.propertyLabel}>Active property</p>
              {showSwitcher ? (
                <select
                  className={styles.propertySelect}
                  value={building.id}
                  onChange={(e) => selectBuilding(e.target.value)}
                >
                  {buildings.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} · {formatBuildingLocation(b)}
                    </option>
                  ))}
                </select>
              ) : (
                <p className={styles.propertyName}>
                  {building.name}
                  <span>{formatBuildingLocation(building)}</span>
                </p>
              )}
            </div>
          ) : null}
        </div>

        <nav className={styles.nav}>
          {nav.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                title={item.desc}
                aria-current={active ? 'page' : undefined}
                className={[styles.navItem, active ? styles.navItemActive : ''].filter(Boolean).join(' ')}
              >
                <span className={styles.navIcon}><Icon size={20} /></span>
                <span className={styles.navLabel}>
                  {item.label}
                  {item.href === '/feedback' && feedbackReplies > 0 ? (
                    <span className={styles.navBadge} aria-label={`${feedbackReplies} new repl${feedbackReplies === 1 ? 'y' : 'ies'}`}>
                      {feedbackReplies}
                    </span>
                  ) : null}
                </span>
                <span className={styles.navDesc}>
                  {item.href === '/feedback' && feedbackReplies > 0 ? 'Team replied — tap to read' : item.desc}
                </span>
              </Link>
            );
          })}
        </nav>

        <div className={styles.sidebarFoot}>
          <div className={styles.footLinks}>
            {showPlatformAdmin ? (
              <Link href="/platform/dashboard" className={styles.apkLink}>
                Platform admin
              </Link>
            ) : null}
            <Link href="/download" className={styles.apkLink}>
              Mobile app
            </Link>
          </div>
          <div className={styles.footUser}>
            <p className={styles.userEmail} title={user?.email ?? undefined}>
              {user?.email}
            </p>
            <button type="button" className={styles.signOut} onClick={() => signOut()}>
              Sign out
            </button>
          </div>
        </div>
      </aside>

      {/* Main content area */}
      <div className={styles.mainCol}>
        <header className={styles.topbar}>
          <div className={styles.topbarInner}>
            <div>
              <p className="kicker">{meta.kicker}</p>
              <h1 className={styles.topTitle}>{meta.title}</h1>
            </div>
            {meta.showActions ? (
              <div className={styles.topActions}>
                <ButtonQuick label="Add tenant" onClick={() => router.push('/tenant/new')} />
                {isOwner ? (
                  <ButtonQuick label="Add PG" variant="ghost" onClick={() => router.push('/setup/building')} />
                ) : null}
              </div>
            ) : null}
          </div>
        </header>
        <main className={styles.main}>
          <div className={styles.mainInner}>
            {blocked ? (
              <EmptyState
                icon={<Lock size={28} />}
                title="Only the owner can open this"
                message="You are signed in as a caretaker. You can check tenants in and out, see empty beds, log enquiries and update maintenance requests."
                action={{ label: 'Go to dashboard', onClick: () => router.push('/dashboard') }}
              />
            ) : (
              children
            )}
          </div>
        </main>
      </div>

      {/* Bottom nav for mobile */}
      <nav className={styles.bottomNav} aria-label="Main navigation">
        {bottomNav.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={[styles.bottomNavItem, active ? styles.bottomNavItemActive : ''].filter(Boolean).join(' ')}
            >
              <Icon size={22} />
              <span className={styles.bottomNavLabel}>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

function ButtonQuick({
  label,
  onClick,
  variant,
}: {
  label: string;
  onClick: () => void;
  variant?: 'ghost';
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[styles.quickBtn, variant === 'ghost' ? styles.quickBtnGhost : ''].filter(Boolean).join(' ')}
    >
      {label}
    </button>
  );
}
