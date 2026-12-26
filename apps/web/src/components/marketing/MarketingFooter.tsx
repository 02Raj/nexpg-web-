import Link from 'next/link';
import { MAILTO, SHOW_PUBLIC_SUPPORT_PHONE, SOCIAL, SUPPORT_HOURS, WHATSAPP_URL } from '@/content/contact';
import { InstagramIcon } from '@/components/marketing/InstagramIcon';
import { WhatsAppFab } from '@/components/marketing/WhatsAppFab';
import s from './marketing.module.css';

export function MarketingFooter() {
  return (
    <>
      <footer className={s.footer}>
        <div className={s.footerInner}>
          <div>
            <div className={s.footerBrand}>
              <span className={s.footerBrandMark}>R</span>
              <span className={s.footerBrandName}>RunMyPG</span>
            </div>
            <p className={s.footerDesc}>
              Owner software for Indian PGs and hostels. Tenants, rooms, occupancy, rent and deposits — on the web and on Android.
            </p>
            <p className={s.footerDesc} style={{ marginTop: 10 }}>
              {SUPPORT_HOURS} support ·{' '}
              <a
                href={SOCIAL.instagram.url}
                target="_blank"
                rel="noopener noreferrer"
                className={s.footerLink}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, verticalAlign: 'middle' }}
              >
                <InstagramIcon size={16} /> @{SOCIAL.instagram.handle}
              </a>
            </p>
            <div style={{ marginTop: 14 }}>
              <a href="https://indieship.app/products/runmypg" target="_blank" rel="noopener noreferrer">
                <img
                  src="https://indieship.app/badges/runmypg.svg?theme=light"
                  alt="Featured on IndieShip"
                  width={260}
                  height={54}
                />
              </a>
            </div>
          </div>
          <div>
            <p className={s.footerColTitle}>Product</p>
            <ul className={s.footerLinks}>
              <li>
                <Link href="/pg-management-software" className={s.footerLink}>
                  PG software
                </Link>
              </li>
              <li>
                <Link href="/hostel-management-software" className={s.footerLink}>
                  Hostel software
                </Link>
              </li>
              <li>
                <Link href="/pg-rent-collection-software" className={s.footerLink}>
                  Rent collection
                </Link>
              </li>
              <li>
                <Link href="/tenant-management-software" className={s.footerLink}>
                  Tenant management
                </Link>
              </li>
              <li>
                <Link href="/room-and-bed-management" className={s.footerLink}>
                  Rooms &amp; beds
                </Link>
              </li>
              <li>
                <Link href="/features" className={s.footerLink}>
                  Features
                </Link>
              </li>
              <li>
                <Link href="/pricing" className={s.footerLink}>
                  Pricing
                </Link>
              </li>
              <li>
                <Link href="/cities" className={s.footerLink}>
                  Cities
                </Link>
              </li>
              <li>
                <Link href="/download" prefetch={false} className={s.footerLink}>
                  Android App
                </Link>
              </li>
              <li>
                <Link href="/trackmypg-alternative" className={s.footerLink}>
                  TrackMyPG Alternative
                </Link>
              </li>
              <li>
                <Link href="/free-tools" className={s.footerLink}>
                  Free PG Tools
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <p className={s.footerColTitle}>Company</p>
            <ul className={s.footerLinks}>
              <li>
                <Link href="/about" className={s.footerLink}>
                  About
                </Link>
              </li>
              <li>
                <Link href="/blog" className={s.footerLink}>
                  Blog
                </Link>
              </li>
              <li>
                <Link href="/contact" className={s.footerLink}>
                  Contact
                </Link>
              </li>
              <li>
                <Link href="/login" className={s.footerLink}>
                  Log in
                </Link>
              </li>
              <li>
                <Link href="/signup" className={s.footerLink}>
                  Sign up
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <p className={s.footerColTitle}>Resources</p>
            <ul className={s.footerLinks}>
              <li>
                <Link href="/help" className={s.footerLink}>
                  Help Center
                </Link>
              </li>
              <li>
                <Link href="/#faq" className={s.footerLink}>
                  FAQ
                </Link>
              </li>
              {SHOW_PUBLIC_SUPPORT_PHONE ? (
                <li>
                  <a href={WHATSAPP_URL} className={s.footerLink} target="_blank" rel="noopener noreferrer">
                    WhatsApp
                  </a>
                </li>
              ) : null}
              <li>
                <a href={MAILTO.support} className={s.footerLink}>
                  support@runmypg.in
                </a>
              </li>
              <li>
                <a href={SOCIAL.instagram.url} className={s.footerLink} target="_blank" rel="noopener noreferrer">
                  Instagram
                </a>
              </li>
            </ul>
          </div>
          <div>
            <p className={s.footerColTitle}>Legal</p>
            <ul className={s.footerLinks}>
              <li>
                <Link href="/privacy" className={s.footerLink}>
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className={s.footerLink}>
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link href="/refund" className={s.footerLink}>
                  Refund Policy
                </Link>
              </li>
              <li>
                <Link href="/cookies" className={s.footerLink}>
                  Cookie Policy
                </Link>
              </li>
              <li>
                <Link href="/cookies/preferences" className={s.footerLink}>
                  Cookie Preferences
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className={s.footerBottom}>
          {/* Pages are built ahead of time, so after 1 January the built year differs from the browser's. */}
          <p className={s.footerCopy} suppressHydrationWarning>© {new Date().getFullYear()} RunMyPG. All rights reserved.</p>
          <p className={s.footerCities}>
            <Link href="/cities" className={s.footerLink}>
              Delhi · Noida · Gurgaon · Bengaluru · Pune · Hyderabad · more cities
            </Link>
          </p>
        </div>
      </footer>
      {SHOW_PUBLIC_SUPPORT_PHONE ? <WhatsAppFab /> : null}
    </>
  );
}
