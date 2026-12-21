import { env } from '@/lib/env';
import type { Database } from '@/types/database';
import { upiPayUri } from '@nexpg/shared/money-docs';
import { createClient } from '@supabase/supabase-js';
import type { Metadata } from 'next';
import QRCode from 'qrcode';
import { CopyUpi } from './CopyUpi';
import s from './pay.module.css';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Pay rent by UPI',
  robots: { index: false, follow: false },
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const inr = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2, minimumFractionDigits: 0 }).format(n);
const monthOf = (iso: string) =>
  new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' }).format(new Date(`${iso.slice(0, 10)}T00:00:00+05:30`));

async function loadBill(token: string) {
  if (!UUID.test(token) || !env.isConfigured) return null;
  const supabase = createClient<Database>(env.supabaseUrl, env.supabaseAnonKey, { auth: { persistSession: false } });
  const { data, error } = await supabase.rpc('rpc_pay_page', { p_token: token });
  if (error || !data || !data.length) return null;
  return data[0];
}

export default async function PayPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const bill = await loadBill(token);

  if (!bill) {
    return (
      <main className={s.page}>
        <section className={s.card}>
          <h1 className={s.title}>Link not found</h1>
          <p className={s.muted}>This payment link is not valid. Ask your PG owner for a new one.</p>
        </section>
      </main>
    );
  }

  const due = Number(bill.balance_due);
  const month = monthOf(bill.billing_period);
  const settled = bill.status === 'paid' || due <= 0;
  const uri = bill.upi_id && !settled
    ? upiPayUri({ upiId: bill.upi_id, payeeName: bill.upi_payee_name, amount: due, note: `Rent ${month} ${bill.tenant_first_name}` })
    : null;
  const qr = uri ? await QRCode.toString(uri, { type: 'svg', margin: 1, width: 220, errorCorrectionLevel: 'M' }) : null;

  return (
    <main className={s.page}>
      <section className={s.card}>
        <p className={s.kicker}>{bill.building_name}</p>
        <h1 className={s.title}>
          {settled ? 'Nothing to pay' : `${month} rent`}
        </h1>
        <p className={s.muted}>Hi {bill.tenant_first_name}</p>

        {settled ? (
          <p className={s.paid}>This bill is fully paid. Thank you!</p>
        ) : (
          <>
            <div className={s.amountBox}>
              <span>Amount due</span>
              <strong>{inr(due)}</strong>
              {due < Number(bill.bill_amount) ? <small>of {inr(Number(bill.bill_amount))} (part already paid)</small> : null}
            </div>

            {uri && bill.upi_id ? (
              <>
                <a href={uri} className={s.payBtn}>
                  Pay {inr(due)} with a UPI app
                </a>
                <p className={s.hint}>Opens Google Pay, PhonePe, Paytm or your bank app with the amount filled in.</p>
                {qr ? (
                  <div className={s.qrWrap}>
                    <div className={s.qr} dangerouslySetInnerHTML={{ __html: qr }} />
                    <p className={s.hint}>Paying from another phone? Scan this QR.</p>
                  </div>
                ) : null}
                <CopyUpi upiId={bill.upi_id} payee={bill.upi_payee_name} />
                <p className={s.hint}>
                  If your app blocks the button, copy the UPI ID and pay {inr(due)} to it, or scan the QR.
                </p>
              </>
            ) : (
              <p className={s.muted}>Please pay {bill.building_name} by your usual method.</p>
            )}
          </>
        )}

        <footer className={s.footer}>
          <p>Money goes straight to {bill.upi_payee_name}. After paying, send the screenshot to your PG owner so they can mark it paid.</p>
          <p className={s.powered}>Payment link by RunMyPG · runmypg.in</p>
        </footer>
      </section>
    </main>
  );
}
