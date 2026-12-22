'use client';

import Link from 'next/link';
import { Fragment, useEffect, useState } from 'react';
import s from './marketing.module.css';

const NAV_LINKS: { label: string; hash?: string; href?: string }[] = [
  { label: 'Live demo', hash: '#demo' },
  { label: 'Features', href: '/features' },
  { label: 'Pricing', href: '/pricing' },
  { label: 'Free tools', href: '/free-tools' },
  { label: 'Android app', href: '/download' },
  { label: 'Cities', href: '/cities' },
  { label: 'Blog', href: '/blog' },
  { label: 'Help', href: '/help' },
];

/**
 * Shared marketing navigation.
 * `onHome` renders in-page hash links; elsewhere hash links point at the home page.
 */
export function MarketingNav({
  isLoggedIn,
  onHome = false,
  forceScrolled = false,
}: {
  isLoggedIn: boolean;
  onHome?: boolean;
  forceScrolled?: boolean;
}) {
  const [scrolled, setScrolled] = useState(forceScrolled);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (forceScrolled) return;
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [forceScrolled]);

  const primaryHref = isLoggedIn ? '/dashboard' : '/signup';
  const primaryLabel = isLoggedIn ? 'Go to Dashboard' : 'Start free';
  const close = () => setOpen(false);

  const renderLink = (item: (typeof NAV_LINKS)[number], className: string, onClick?: () => void) => {
    if (item.hash) {
      const href = onHome ? item.hash : `/${item.hash}`;
      return onHome ? (
        <a href={href} className={className} onClick={onClick}>
          {item.label}
        </a>
      ) : (
        <Link href={href} className={className} onClick={onClick}>
          {item.label}
        </Link>
      );
    }
    return (
      <Link href={item.href!} className={className} onClick={onClick} prefetch={item.href === '/download' ? false : undefined}>
        {item.label}
      </Link>
    );
  };

  return (
    <>
      <header>
        <nav className={`${s.navbar} ${scrolled ? s.navbarScrolled : ''}`} aria-label="Primary">
          <div className={s.navLeft}>
            <Link href="/" className={s.navBrand} aria-label="RunMyPG home">
              <span className={s.navBrandMark}>R</span>
              <span className={s.navBrandName}>RunMyPG</span>
            </Link>
            <ul className={s.navLinks}>
              {NAV_LINKS.map((item) => (
                <li key={item.label}>{renderLink(item, s.navLink)}</li>
              ))}
            </ul>
          </div>
          <div className={s.navRight}>
            {!isLoggedIn && (
              <Link href="/login" className={s.navBtnLogin}>
                Log in
              </Link>
            )}
            <Link href={primaryHref} className={s.navBtnPrimary}>
              <span className={s.navCtaLong}>
                {primaryLabel}
                {!isLoggedIn ? ' →' : ''}
              </span>
              <span className={s.navCtaShort}>{isLoggedIn ? 'Open' : 'Start free'}</span>
            </Link>
            <button
              type="button"
              className={s.mobileMenuBtn}
              onClick={() => setOpen((v) => !v)}
              aria-label={open ? 'Close navigation' : 'Open navigation'}
              aria-expanded={open}
              aria-controls="mobile-menu"
            >
              {open ? '✕' : '☰'}
            </button>
          </div>
        </nav>
      </header>

      {open ? (
        <div className={s.mobileMenu} id="mobile-menu">
          {NAV_LINKS.map((item) => (
            <Fragment key={item.label}>{renderLink(item, s.mobileMenuLink, close)}</Fragment>
          ))}
          <Link href="/about" className={s.mobileMenuLink} onClick={close}>
            About
          </Link>
          <Link href="/contact" className={s.mobileMenuLink} onClick={close}>
            Contact
          </Link>
          <div className={s.mobileMenuDivider} />
          {!isLoggedIn && (
            <Link href="/login" className={s.mobileMenuLink} onClick={close}>
              Log in
            </Link>
          )}
          <Link href={primaryHref} className={s.mobileMenuLink} onClick={close}>
            {primaryLabel} →
          </Link>
        </div>
      ) : null}
    </>
  );
}
