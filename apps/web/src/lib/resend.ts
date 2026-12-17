import { env } from '@/lib/env';

type SendResendEmailInput = {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
};

type SendResendEmailResult =
  | { ok: true; id: string }
  | { ok: false; skipped?: boolean; error: string };

const RESEND_API_URL = 'https://api.resend.com/emails';
const DEFAULT_FROM_EMAIL = 'Divyansh | RunMyPG <hello@runmypg.in>';
const PRODUCTION_SITE_URL = 'https://www.runmypg.in';

function getPublicSiteUrl(): string {
  const configured = env.siteUrl.replace(/\/+$/, '');
  if (!configured || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(configured)) {
    return PRODUCTION_SITE_URL;
  }
  return configured;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function sendResendEmail(input: SendResendEmailInput): Promise<SendResendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return { ok: false, skipped: true, error: 'RESEND_API_KEY is not configured' };
  }

  const from = process.env.RESEND_FROM_EMAIL?.trim() || DEFAULT_FROM_EMAIL;

  const response = await fetch(RESEND_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [input.to],
      reply_to: input.replyTo ?? 'hello@runmypg.in',
      subject: input.subject,
      html: input.html,
      text: input.text,
    }),
  });

  if (!response.ok) {
    // Upstream body may echo recipient addresses or key metadata: log only.
    const errorBody = await response.text().catch(() => '');
    console.error(`[resend] send failed (${response.status}):`, errorBody || response.statusText);
    return { ok: false, error: `Resend API error (${response.status})` };
  }

  const payload = (await response.json().catch(() => ({}))) as { id?: string };
  return { ok: true, id: payload.id ?? '' };
}

export async function sendWelcomeEmail(params: {
  email: string;
  fullName?: string | null;
}): Promise<SendResendEmailResult> {
  const siteUrl = getPublicSiteUrl();
  const dashboardUrl = `${siteUrl}/dashboard`;
  const rawName = (params.fullName ?? '').trim();
  const firstName = rawName ? rawName.split(/\s+/)[0] : 'there';
  const safeName = escapeHtml(firstName);

  const subject = 'Welcome to RunMyPG — Set up your PG in 2 minutes';

  const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  </head>
  <body style="margin:0;padding:0;background-color:#f7f5f1;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#16302b;-webkit-font-smoothing:antialiased;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f7f5f1;padding:36px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;background-color:#fffcf7;border-radius:16px;border:1px solid #e6e2da;overflow:hidden;">
            <!-- Header -->
            <tr>
              <td style="padding:24px 32px;border-bottom:1px solid #e6e2da;background-color:#fffcf7;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                  <tr>
                    <td style="vertical-align:middle;">
                      <table role="presentation" cellspacing="0" cellpadding="0">
                        <tr>
                          <td style="width:32px;height:32px;background-color:#16302b;border-radius:8px;text-align:center;vertical-align:middle;font-family:Georgia,serif;font-size:17px;font-weight:700;color:#f7f5f1;">
                            R
                          </td>
                          <td style="padding-left:10px;font-size:18px;font-weight:700;letter-spacing:-0.01em;color:#16302b;">
                            RunMyPG
                          </td>
                        </tr>
                      </table>
                    </td>
                    <td align="right" style="vertical-align:middle;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:10px;font-weight:600;letter-spacing:0.14em;text-transform:uppercase;color:#a8621f;">
                      Owner Console
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Body -->
            <tr>
              <td style="padding:32px 32px 28px;">
                <p style="margin:0 0 10px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;font-weight:600;letter-spacing:0.16em;text-transform:uppercase;color:#a8621f;">
                  WELCOME ABOARD
                </p>
                <h1 style="margin:0 0 14px;font-family:Georgia,'Times New Roman',serif;font-size:26px;line-height:1.22;font-weight:600;color:#16302b;letter-spacing:-0.01em;">
                  Welcome to RunMyPG, ${safeName}.
                </h1>
                <p style="margin:0 0 24px;font-size:15px;line-height:1.65;color:#4a5d58;">
                  Your PG owner account is ready. You can set up your property, rooms, and beds in a few minutes — and keep rent, deposits, and occupancy organised in one place.
                </p>

                <!-- 3-step setup card -->
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#efebe3;border-radius:12px;border:1px solid #e2ddd3;margin-bottom:26px;">
                  <tr>
                    <td style="padding:20px 22px;">
                      <p style="margin:0 0 14px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;color:#16302b;">
                        Quick 3-step setup
                      </p>
                      <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                        <tr>
                          <td width="28" valign="top" style="padding:0 0 10px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;font-weight:700;color:#a8621f;">01</td>
                          <td valign="top" style="padding:0 0 10px;font-size:14px;line-height:1.5;color:#16302b;"><strong>Add your PG property</strong> — name, city &amp; address</td>
                        </tr>
                        <tr>
                          <td width="28" valign="top" style="padding:0 0 10px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;font-weight:700;color:#a8621f;">02</td>
                          <td valign="top" style="padding:0 0 10px;font-size:14px;line-height:1.5;color:#16302b;"><strong>Create rooms &amp; beds</strong> — single, double or triple sharing</td>
                        </tr>
                        <tr>
                          <td width="28" valign="top" style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;font-weight:700;color:#3c7a5e;">03</td>
                          <td valign="top" style="font-size:14px;line-height:1.5;color:#16302b;"><strong>Check in tenants</strong> — track monthly rent &amp; dues automatically</td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                </table>

                <!-- CTA Button -->
                <table role="presentation" cellspacing="0" cellpadding="0" style="margin-bottom:26px;">
                  <tr>
                    <td style="border-radius:10px;background-color:#16302b;">
                      <a href="${escapeHtml(dashboardUrl)}" style="display:inline-block;padding:13px 24px;font-size:14px;font-weight:600;color:#fffcf7;text-decoration:none;border-radius:10px;">
                        Open RunMyPG Dashboard &rarr;
                      </a>
                    </td>
                  </tr>
                </table>

                <p style="margin:0 0 18px;font-size:14px;line-height:1.65;color:#4a5d58;">
                  Need help moving from a register or Excel sheet? Just reply to this email — I personally read and reply to every message.
                </p>

                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-top:1px solid #e6e2da;padding-top:18px;">
                  <tr>
                    <td style="font-size:14px;line-height:1.6;color:#16302b;">
                      <strong>Divyansh Raj</strong><br/>
                      <span style="color:#5f716d;font-size:13px;">Founder, RunMyPG &middot; <a href="mailto:hello@runmypg.in" style="color:#a8621f;text-decoration:none;">hello@runmypg.in</a></span>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td style="padding:16px 32px;background-color:#efebe3;border-top:1px solid #e6e2da;font-size:12px;color:#5f716d;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                  <tr>
                    <td>RunMyPG &middot; PG Management Software for Indian Owners</td>
                    <td align="right"><a href="${escapeHtml(siteUrl)}" style="color:#16302b;text-decoration:none;font-weight:600;">runmypg.in</a></td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = [
    `Welcome to RunMyPG, ${firstName}!`,
    '',
    'Thanks for creating your RunMyPG account. You can set up your property and start tracking beds, rent, and deposits in just a couple of minutes.',
    '',
    'Quick 3-step setup:',
    '1. Add your PG property details',
    '2. Create your rooms & bed counts',
    '3. Check in tenants and track monthly rent',
    '',
    `Open RunMyPG Dashboard: ${dashboardUrl}`,
    '',
    'Need help importing your current register or setting up rooms? Just reply to this email — I read every message.',
    '',
    '— Divyansh Raj, Founder, RunMyPG',
  ].join('\n');

  return sendResendEmail({
    to: params.email,
    subject,
    html,
    text,
    replyTo: 'hello@runmypg.in',
  });
}

export async function sendLeadOutreachEmail(params: {
  to: string;
  subject: string;
  headline?: string;
  body: string;
}): Promise<SendResendEmailResult> {
  const siteUrl = getPublicSiteUrl();
  const trimmedHeadline = (params.headline ?? '').trim();
  const paragraphs = params.body
    .split(/\r?\n\r?\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const bodyHtml = paragraphs
    .map(
      (p) =>
        `<p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#16302b;">${escapeHtml(p).replace(/\r?\n/g, '<br/>')}</p>`
    )
    .join('\n                ');

  const headlineHtml = trimmedHeadline
    ? `<h1 style="margin:0 0 18px;font-family:Georgia,'Times New Roman',serif;font-size:24px;line-height:1.25;font-weight:600;color:#16302b;letter-spacing:-0.01em;">${escapeHtml(trimmedHeadline)}</h1>`
    : '';

  const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  </head>
  <body style="margin:0;padding:0;background-color:#f7f5f1;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#16302b;-webkit-font-smoothing:antialiased;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f7f5f1;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;background-color:#fffcf7;border-radius:16px;border:1px solid #e6e2da;overflow:hidden;">
            <tr>
              <td style="padding:20px 32px;border-bottom:1px solid #e6e2da;background-color:#fffcf7;">
                <table role="presentation" cellspacing="0" cellpadding="0">
                  <tr>
                    <td style="width:30px;height:30px;background-color:#16302b;border-radius:8px;text-align:center;vertical-align:middle;font-family:Georgia,serif;font-size:16px;font-weight:700;color:#f7f5f1;">
                      R
                    </td>
                    <td style="padding-left:10px;font-size:17px;font-weight:700;letter-spacing:-0.01em;color:#16302b;">
                      RunMyPG
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:28px 32px;">
                ${headlineHtml}
                ${bodyHtml}
                <table role="presentation" cellspacing="0" cellpadding="0" style="margin:22px 0 24px;">
                  <tr>
                    <td style="border-radius:10px;background-color:#16302b;">
                      <a href="${escapeHtml(siteUrl)}" style="display:inline-block;padding:12px 22px;font-size:14px;font-weight:600;color:#fffcf7;text-decoration:none;border-radius:10px;">
                        Explore RunMyPG Free &rarr;
                      </a>
                    </td>
                  </tr>
                </table>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-top:1px solid #e6e2da;padding-top:16px;">
                  <tr>
                    <td style="font-size:14px;line-height:1.6;color:#16302b;">
                      <strong>Divyansh Raj</strong><br/>
                      <span style="color:#5f716d;font-size:13px;">Founder, RunMyPG &middot; <a href="mailto:hello@runmypg.in" style="color:#a8621f;text-decoration:none;">hello@runmypg.in</a></span>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:14px 32px;background-color:#efebe3;border-top:1px solid #e6e2da;font-size:12px;color:#5f716d;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                  <tr>
                    <td>RunMyPG &middot; PG Management Software<br/><span style="font-size:11px;">Not useful for you? Reply &ldquo;unsubscribe&rdquo; and we won&rsquo;t email you again.</span></td>
                    <td align="right"><a href="${escapeHtml(siteUrl)}" style="color:#16302b;text-decoration:none;font-weight:600;">runmypg.in</a></td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = [trimmedHeadline, '', params.body.trim(), '', `— Divyansh Raj, Founder, RunMyPG (${siteUrl})`, '', 'Not useful for you? Reply "unsubscribe" and we will not email you again.']
    .filter((line, idx, arr) => !(line === '' && (idx === 0 || arr[idx - 1] === '')))
    .join('\n');

  return sendResendEmail({
    to: params.to,
    subject: params.subject,
    html,
    text,
    replyTo: 'hello@runmypg.in',
  });
}
