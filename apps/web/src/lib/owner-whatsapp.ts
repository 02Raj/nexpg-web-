import { isIndianMobile, normalizeIndianMobile, type SetupCounts, type SetupStep, setupStep } from '@nexpg/shared/setup';

export type WhatsAppLang = 'hi' | 'en';

/** What the outreach message is about: the setup step they stopped at, or how an owner who finished setup is doing. */
export type WhatsAppStage = Exclude<SetupStep, 'done'> | 'using' | 'quiet';

export type OwnerWhatsAppInput = {
  fullName: string | null;
  pgName: string | null;
  counts: SetupCounts;
  /** Latest sign-in or saved record; null when unknown. */
  lastActiveAt: string | null;
  now?: number;
};

const SITE = 'https://www.runmypg.in';
const QUIET_DAYS = 7;

export const STAGE_LABEL: Record<WhatsAppStage, string> = {
  property: 'Signed up, no PG added',
  rooms: 'PG added, no rooms or beds',
  tenants: 'Beds ready, no tenants',
  bills: 'Tenants added, no bill',
  using: 'Using it — ask for feedback',
  quiet: 'Set up, but not back in 7+ days',
};

/** 10-digit Indian mobile for wa.me, or null when the number cannot be messaged. */
export function whatsappNumber(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const digits = normalizeIndianMobile(phone);
  return isIndianMobile(digits) ? digits : null;
}

export function whatsappUrl(phone10: string, text: string) {
  return `https://wa.me/91${phone10}?text=${encodeURIComponent(text)}`;
}

export function whatsappStage(input: OwnerWhatsAppInput): WhatsAppStage {
  const step = setupStep(input.counts);
  if (step !== 'done') return step;
  const now = input.now ?? Date.now();
  const last = input.lastActiveAt ? Date.parse(input.lastActiveAt) : NaN;
  return Number.isFinite(last) && now - last > QUIET_DAYS * 86400000 ? 'quiet' : 'using';
}

function firstName(full: string | null) {
  const first = (full ?? '').trim().split(/\s+/)[0] ?? '';
  if (!first || first.includes('@')) return '';
  return first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
}

/** Short, personal message for the owner's stage. The admin reads and edits it before it opens in WhatsApp. */
function messageBody(input: OwnerWhatsAppInput, lang: WhatsAppLang): string {
  const stage = whatsappStage(input);
  const name = firstName(input.fullName);
  const pg = input.pgName?.trim() || (lang === 'hi' ? 'aapka PG' : 'your PG');
  const tenants = input.counts.tenants;

  if (lang === 'en') {
    const hi = `Hi${name ? ` ${name}` : ''}, this is from RunMyPG. Thanks for signing up!`;
    switch (stage) {
      case 'property':
        return `${hi}\n\nI saw you haven't added your PG yet. Was something confusing, or did you just not get time?\n\nIt takes about 2 minutes: PG name and rooms. If you like, send me your room list here and I'll help you set it up.`;
      case 'rooms':
        return `${hi}\n\n${pg} is added, but the rooms and beds aren't yet. Once they're in, you'll see every empty and filled bed on one screen.\n\nAnything stopping you? Tell me and I'll help.`;
      case 'tenants':
        return `${hi}\n\nYour beds are ready in ${pg}, but no tenants added yet. What's stopping you?\n\nIf your tenant list is in Excel or a diary, send me a photo or the file and I'll help you get them in. After that, rent, deposits and who is due are all tracked.`;
      case 'bills':
        return `${hi}\n\nYou've added tenants in ${pg}. The next step is creating this month's rent bills, so you can see who has paid and who hasn't.\n\nDid you get stuck anywhere? Reply here and I'll help.`;
      case 'using':
        return `Hi${name ? ` ${name}` : ''}, this is from RunMyPG. Good to see ${pg} running with ${tenants} tenant${tenants === 1 ? '' : 's'}!\n\nHow is it going so far? Anything confusing or missing? Even one line helps, we fix what owners tell us first.`;
      case 'quiet':
        return `Hi${name ? ` ${name}` : ''}, this is from RunMyPG. You set up ${pg}, but haven't been back in a while.\n\nDid something not work for you? Please tell me honestly, even one line helps. If anything is stuck, I'll fix it.`;
    }
  }

  const hi = `Namaste${name ? ` ${name} ji` : ''}, main RunMyPG se baat kar raha hoon. Sign up karne ke liye thank you!`;
  switch (stage) {
    case 'property':
      return `${hi}\n\nMaine dekha aapne abhi tak apna PG add nahi kiya. Kuch samajh nahi aaya, ya time nahi mila?\n\nSirf 2 minute lagte hain: PG ka naam aur rooms. Chahein to apni room list yahin bhej dijiye, main setup mein help kar dunga.`;
    case 'rooms':
      return `${hi}\n\n${pg} add ho gaya hai, par rooms aur beds abhi baaki hain. Ye add hote hi aapko ek screen par dikhega kaunsa bed khaali hai, kaunsa bhara.\n\nKahin atak gaye? Bataiye, main help karta hoon.`;
    case 'tenants':
      return `${hi}\n\n${pg} mein beds ready hain, par abhi tak koi tenant add nahi hua. Kya dikkat aa rahi hai?\n\nAgar tenants ki list Excel ya diary mein hai, to photo ya file yahin bhej dijiye, main add karwa dunga. Uske baad rent, deposit aur kiska baaki hai, sab track hoga.`;
    case 'bills':
      return `${hi}\n\n${pg} mein tenants add ho gaye hain. Agla step hai is mahine ka rent bill banana, taaki dikhe kisne diya aur kisne nahi.\n\nKahin atke ho to yahin reply kijiye, main help karta hoon.`;
    case 'using':
      return `Namaste${name ? ` ${name} ji` : ''}, main RunMyPG se baat kar raha hoon. Accha laga dekh kar ki ${pg} mein ${tenants} tenant${tenants === 1 ? '' : 's'} ke saath kaam chal raha hai!\n\nAb tak kaisa lag raha hai? Kuch confusing ya missing lage to bataiye, ek line bhi kaafi hai. Owners jo bolte hain wo hum pehle theek karte hain.`;
    case 'quiet':
      return `Namaste${name ? ` ${name} ji` : ''}, main RunMyPG se baat kar raha hoon. Aapne ${pg} setup kiya tha, par kaafi din se wapas nahi aaye.\n\nKuch kaam ka nahi laga ya koi dikkat aayi? Seedha bata dijiye, ek line bhi help karegi. Kuch atka hai to main theek kar dunga.`;
  }
}

/** The app page for the owner's next step. Signed-out owners go through login and land back on it. */
export const STAGE_PATH: Record<WhatsAppStage, string> = {
  property: '/setup/building',
  rooms: '/setup/rooms',
  tenants: '/tenant/new',
  bills: '/bills',
  using: '/dashboard',
  quiet: '/dashboard',
};

const LINK_TEXT: Record<WhatsAppLang, Record<WhatsAppStage, string>> = {
  en: {
    property: 'Add your PG here',
    rooms: 'Add rooms and beds here',
    tenants: 'Add your first tenant here',
    bills: 'Create rent bills here',
    using: 'Open your dashboard',
    quiet: 'Open your dashboard',
  },
  hi: {
    property: 'Yahan se PG add kijiye',
    rooms: 'Yahan se rooms aur beds add kijiye',
    tenants: 'Yahan se pehla tenant add kijiye',
    bills: 'Yahan se rent bill banaiye',
    using: 'Apna dashboard kholiye',
    quiet: 'Apna dashboard kholiye',
  },
};

/** Short, personal message for the owner's stage, ending with a link straight to that step in the app. */
export function ownerWhatsAppMessage(input: OwnerWhatsAppInput, lang: WhatsAppLang): string {
  const stage = whatsappStage(input);
  return `${messageBody(input, lang)}\n\n${LINK_TEXT[lang][stage]}: ${SITE}${STAGE_PATH[stage]}`;
}

const SENT_KEY = 'runmypg-owner-whatsapp-sent';

/** When this browser last opened WhatsApp for each owner. Kept locally: WhatsApp gives no delivery signal anyway. */
export function readWhatsAppSent(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    return JSON.parse(window.localStorage.getItem(SENT_KEY) ?? '{}') as Record<string, string>;
  } catch {
    return {};
  }
}

export function markWhatsAppSent(ownerId: string, at = new Date().toISOString()) {
  const next = { ...readWhatsAppSent(), [ownerId]: at };
  try {
    window.localStorage.setItem(SENT_KEY, JSON.stringify(next));
  } catch {
    /* storage full or blocked: the link still opened */
  }
  return next;
}
