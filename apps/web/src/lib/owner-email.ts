/**
 * Founder-style email to a PG owner. Pure (no env, no server-only) so the admin
 * preview renders exactly the HTML that is sent.
 */

export const PRODUCTION_SITE_URL = 'https://www.runmypg.in';

/** Allowed button targets — the admin cannot point owners at arbitrary URLs. */
export const CHECKIN_CTA_PATHS = ['/dashboard', '/setup/building', '/setup/rooms', '/tenant/new', '/bills', '/tools', '/enquiries', '/feedback', '/download'] as const;

export function publicSiteUrl(configured: string | undefined | null): string {
  const url = (configured ?? '').replace(/\/+$/, '');
  if (!url || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(url)) return PRODUCTION_SITE_URL;
  return url;
}

function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export type OwnerEmailInput = {
  headline: string;
  body: string;
  ctaLabel?: string | null;
  ctaPath?: string | null;
  siteUrl: string;
};

export function buildOwnerEmail(input: OwnerEmailInput): { html: string; text: string; ctaUrl: string | null } {
  const headline = input.headline.trim();
  const paragraphs = input.body
    .split(/\r?\n\r?\n+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const path = (CHECKIN_CTA_PATHS as readonly string[]).includes(input.ctaPath ?? '') ? input.ctaPath! : null;
  const ctaLabel = (input.ctaLabel ?? '').trim();
  const ctaUrl = path && ctaLabel ? `${input.siteUrl}${path}` : null;

  const bodyHtml = paragraphs
    .map((p) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#16302b;">${esc(p).replace(/\r?\n/g, '<br/>')}</p>`)
    .join('\n');

  const headlineHtml = headline
    ? `<h1 style="margin:0 0 18px;font-family:Georgia,'Times New Roman',serif;font-size:24px;line-height:1.25;font-weight:600;color:#16302b;">${esc(headline)},</h1>`
    : '';

  const ctaHtml = ctaUrl
    ? `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:22px 0 24px;"><tr><td style="border-radius:10px;background-color:#16302b;"><a href="${esc(ctaUrl)}" style="display:inline-block;padding:12px 22px;font-size:14px;font-weight:600;color:#fffcf7;text-decoration:none;border-radius:10px;">${esc(ctaLabel)} &rarr;</a></td></tr></table>`
    : '';

  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /></head>
<body style="margin:0;padding:0;background-color:#f7f5f1;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#16302b;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f7f5f1;padding:32px 16px;"><tr><td align="center">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;background-color:#fffcf7;border-radius:16px;border:1px solid #e6e2da;overflow:hidden;">
<tr><td style="padding:20px 32px;border-bottom:1px solid #e6e2da;">
<table role="presentation" cellspacing="0" cellpadding="0"><tr>
<td style="width:30px;height:30px;background-color:#16302b;border-radius:8px;text-align:center;vertical-align:middle;font-family:Georgia,serif;font-size:16px;font-weight:700;color:#f7f5f1;">R</td>
<td style="padding-left:10px;font-size:17px;font-weight:700;color:#16302b;">RunMyPG</td>
</tr></table></td></tr>
<tr><td style="padding:28px 32px;">
${headlineHtml}
${bodyHtml}
${ctaHtml}
<p style="margin:0 0 18px;font-size:13.5px;line-height:1.6;color:#4a5d58;">Stuck anywhere? Just reply to this email — I read every message.</p>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-top:1px solid #e6e2da;"><tr><td style="padding-top:16px;font-size:14px;line-height:1.6;color:#16302b;">
<strong>Divyansh Raj</strong><br/><span style="color:#5f716d;font-size:13px;">Founder, RunMyPG &middot; <a href="mailto:hello@runmypg.in" style="color:#a8621f;text-decoration:none;">hello@runmypg.in</a></span>
</td></tr></table>
</td></tr>
<tr><td style="padding:14px 32px;background-color:#efebe3;border-top:1px solid #e6e2da;font-size:12px;color:#5f716d;">RunMyPG &middot; PG management for Indian owners &middot; <a href="${esc(input.siteUrl)}" style="color:#16302b;text-decoration:none;font-weight:600;">runmypg.in</a></td></tr>
</table></td></tr></table>
</body></html>`;

  const text = [
    headline ? `${headline},` : '',
    paragraphs.join('\n\n'),
    ctaUrl ? `${ctaLabel}: ${ctaUrl}` : '',
    'Stuck anywhere? Just reply to this email — I read every message.',
    '— Divyansh Raj, Founder, RunMyPG (hello@runmypg.in)',
  ]
    .filter(Boolean)
    .join('\n\n');

  return { html, text, ctaUrl };
}
