'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { queryClient } from '@/lib/query';
import { PLATFORM_ALERTS_KEY, usePlatformAlerts } from '@/hooks/usePlatformAlerts';
import { Activity, AlertTriangle, LayoutDashboard, Target, Mail, MessageSquare, Send, Smartphone, Users, Video } from 'lucide-react';
import styles from './platform-shell.module.css';
import { Megaphone, Radar } from 'lucide-react';

const NAV = [
  { href: '/platform/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/platform/activity', label: 'Live activity', icon: Activity },
  { href: '/platform/errors', label: 'Error logs', icon: AlertTriangle },
  { href: '/platform/goals', label: 'Monetize goals', icon: Target },
  { href: '/platform/owners', label: 'PG owners', icon: Users },
  { href: '/platform/leads', label: 'Growth & Leads', icon: Send },
  { href: '/platform/monid', label: 'Monid Lead Finder', icon: Radar },
  { href: '/platform/marketing', label: 'Marketing & Ads', icon: Megaphone },
  { href: '/platform/contact', label: 'Contact inbox', icon: Mail },
  { href: '/platform/feedback', label: 'Owner feedback', icon: MessageSquare },
  { href: '/platform/apk-requests', label: 'Android APK', icon: Smartphone },
  { href: '/platform/video-shorts', label: 'Video shorts', icon: Video },
];

export function PlatformShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname() ?? '';
  const alerts = usePlatformAlerts(true);
  const badge: Record<string, number> = { '/platform/feedback': alerts.feedback, '/platform/contact': alerts.contact };
  const [canAsk, setCanAsk] = useState(false);

  // Opening an inbox marks items read; recount when the page changes.
  useEffect(() => {
    void queryClient.invalidateQueries({ queryKey: PLATFORM_ALERTS_KEY });
  }, [pathname]);

  useEffect(() => {
    setCanAsk(typeof Notification !== 'undefined' && Notification.permission === 'default');
  }, []);

  return (
    <div className={styles.root}>
      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <span className={styles.brandMark}>R</span>
          <div>
            <strong>RunMyPG</strong>
            <small>Platform admin</small>
          </div>
        </div>
        <nav className={styles.nav}>
          {NAV.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={[styles.navItem, active ? styles.navItemActive : ''].filter(Boolean).join(' ')}
              >
                <Icon size={18} />
                {item.label}
                {badge[item.href] ? (
                  <span className={styles.navBadge} aria-label={`${badge[item.href]} new`}>
                    {badge[item.href] > 99 ? '99+' : badge[item.href]}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>
        <div className={styles.sidebarFoot}>
          {canAsk ? (
            <button
              type="button"
              className={styles.alertBtn}
              onClick={() => void Notification.requestPermission().then(() => setCanAsk(false))}
            >
              🔔 Turn on desktop alerts
            </button>
          ) : null}
          <Link href="/dashboard" className={styles.footLink}>
            Owner console →
          </Link>
        </div>
      </aside>
      <div className={styles.mainCol}>
        <header className={styles.topbar}>
          <p className="kicker">Platform</p>
          <h1 className={styles.pageTitle}>{title}</h1>
        </header>
        <main className={styles.main}>{children}</main>
      </div>
    </div>
  );
}
