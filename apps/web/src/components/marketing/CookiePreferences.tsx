'use client';

import { useEffect, useState } from 'react';
import { readCookieConsent, writeCookieConsent } from '@/lib/cookies';
import p from './cookie-preferences.module.css';

export function CookiePreferences() {
  const [optional, setOptional] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setOptional(readCookieConsent().optional);
  }, []);

  return (
    <div className={p.box}>
      <label className={p.row}>
        <input type="checkbox" checked disabled />
        <span>
          <strong>Necessary</strong>
          <span className={p.hint}>Session and login. Always on so the console can work.</span>
        </span>
      </label>
      <label className={p.row}>
        <input type="checkbox" checked={optional} onChange={(e) => { setOptional(e.target.checked); setSaved(false); }} />
        <span>
          <strong>Optional analytics &amp; ad measurement</strong>
          <span className={p.hint}>Off by default. When enabled, we record a browser ID, page path, visit times and ad tags in the URL for the admin portal. Signed-in visits can show your owner account. We do not store IP addresses in analytics. This also turns on the Meta Pixel on public pages to measure our Facebook and Instagram ads (page views and new sign-ups only, never your PG or tenant data).</span>
        </span>
      </label>
      <button
        type="button"
        className={p.save}
        onClick={() => {
          writeCookieConsent(optional);
          setSaved(true);
        }}
      >
        Save choices
      </button>
      {saved ? <p className={p.ok}>Saved on this browser.</p> : null}
    </div>
  );
}
