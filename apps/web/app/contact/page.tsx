import Link from 'next/link';
import { Clock, Mail, MessageCircle, Phone, Rocket } from 'lucide-react';
import { InstagramIcon } from '@/components/marketing/InstagramIcon';
import { JsonLd } from '@/components/JsonLd';
import { MarketingFrame } from '@/components/marketing/MarketingFrame';
import {
  CONTACT,
  MAILTO,
  SHOW_PUBLIC_SUPPORT_PHONE,
  SOCIAL,
  SUPPORT_HOURS,
  WHATSAPP_URL,
} from '@/content/contact';
import { breadcrumbJsonLd, pageMetadata, SITE_NAME, SITE_URL } from '@/lib/seo';
import blog from '../blog/blog.module.css';
import { ContactForm } from './ContactForm';
import c from './contact.module.css';

export const metadata = pageMetadata({
  title: 'Contact RunMyPG: 24/7 Sales & Support',
  description:
    'Talk to the RunMyPG team for a demo, setup help or support for your PG or hostel. 24/7 support by email and Instagram, with replies from a real person.',
  path: '/contact',
});

type Channel = { label: string; value: string; hint: string; href: string; icon: React.ComponentType<{ size?: number }>; external?: boolean };

export default function ContactPage() {
  const channels: Channel[] = [
    ...(SHOW_PUBLIC_SUPPORT_PHONE
      ? [
          {
            label: 'Call us',
            value: CONTACT.phoneDisplay,
            hint: `Support ${SUPPORT_HOURS}`,
            href: `tel:${CONTACT.phoneE164}`,
            icon: Phone,
          },
          {
            label: 'WhatsApp',
            value: CONTACT.phoneDisplay,
            hint: 'Quickest for short questions',
            href: WHATSAPP_URL,
            icon: MessageCircle,
            external: true,
          },
        ]
      : []),
    {
      label: 'Support',
      value: CONTACT.emails.support,
      hint: `Account, bills, Android app — ${SUPPORT_HOURS}`,
      href: MAILTO.support,
      icon: Mail,
    },
    {
      label: 'Sales & demos',
      value: CONTACT.emails.sales,
      hint: 'Setup help and questions before you sign up',
      href: MAILTO.sales,
      icon: Mail,
    },
    {
      label: 'Instagram',
      value: `@${SOCIAL.instagram.handle}`,
      hint: 'Tips for PG owners, updates and DMs',
      href: SOCIAL.instagram.url,
      icon: InstagramIcon,
      external: true,
    },
  ];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      breadcrumbJsonLd([{ name: 'Contact', path: '/contact' }]),
      {
        '@type': 'ContactPage',
        name: `Contact ${SITE_NAME}`,
        url: `${SITE_URL}/contact`,
        mainEntity: { '@id': `${SITE_URL}/#organization` },
      },
    ],
  };

  return (
    <>
      <JsonLd data={jsonLd} />
      <MarketingFrame navScrolled>
        <div className={blog.page}>
          <header className={blog.hero}>
            <p className={blog.kicker}>Contact</p>
            <h1 className={blog.title}>Talk to the {SITE_NAME} team</h1>
            <p className={blog.lead}>
              Questions about running your PG or hostel on {SITE_NAME}? Send a message and a real person replies —
              support is available {SUPPORT_HOURS}.
            </p>
            <p className={c.badge}>
              <Clock size={15} aria-hidden="true" /> {SUPPORT_HOURS} support · English &amp; Hindi
            </p>
          </header>

          <div className={c.layout}>
            <section id="contact-form" aria-labelledby="contact-form-title">
              <ContactForm />
            </section>

            <aside className={c.sideCol}>
              <p className={c.sideKicker}>Talk to us now</p>
              <div className={c.channelList}>
                {channels.map((ch) => {
                  const Icon = ch.icon;
                  return (
                    <a
                      key={ch.label}
                      className={c.channel}
                      href={ch.href}
                      {...(ch.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                    >
                      <span className={c.channelIcon}>
                        <Icon size={19} />
                      </span>
                      <span className={c.channelText}>
                        <span className={c.label}>{ch.label}</span>
                        <span className={c.value}>{ch.value}</span>
                        <span className={c.hint}>{ch.hint}</span>
                      </span>
                      <span className={c.arrow} aria-hidden="true">
                        ↗
                      </span>
                    </a>
                  );
                })}
              </div>

              <div className={c.promo}>
                <span className={c.promoIcon}>
                  <Rocket size={20} />
                </span>
                <p className={c.promoTitle}>Rather see it for yourself?</p>
                <p className={c.promoBody}>
                  Create a free account and add your first building, rooms and beds in one evening — on the web or the
                  Android app.
                </p>
                <div className={c.promoBtns}>
                  <Link href="/signup" className={c.promoPrimary}>
                    Start free →
                  </Link>
                  <Link href="/download" prefetch={false} className={c.promoGhost}>
                    Get the Android app
                  </Link>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </MarketingFrame>
    </>
  );
}
