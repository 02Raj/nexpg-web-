'use client';

import { fetchReceipt } from '@/api/nexpg';
import { AuthGate } from '@/components/AuthGate';
import { ReceiptButtons, receiptInput } from '@/components/payments/PaymentDialog';
import { PageSkeleton } from '@/components/Loading';
import { inrExact } from '@/lib/format';
import { paymentModeLabel, receiptBalance, receiptDate, receiptMonth, receiptNumber } from '@nexpg/shared/receipt';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import s from './receipt.module.css';

export default function ReceiptPage() {
  return (
    <AuthGate>
      <Receipt />
    </AuthGate>
  );
}

function Receipt() {
  const { id } = useParams<{ id: string }>();
  const q = useQuery({ queryKey: ['receipt', id], queryFn: () => fetchReceipt(id), enabled: Boolean(id) });

  if (q.isLoading) {
    return (
      <div style={{ padding: 32, maxWidth: 520, margin: '0 auto' }}>
        <PageSkeleton variant="compact" />
      </div>
    );
  }
  if (q.error || !q.data) {
    return (
      <div className={s.page}>
        <p>Receipt not found, or you don&apos;t have access to it.</p>
        <Link href="/bills">Back to bills</Link>
      </div>
    );
  }

  const d = q.data;
  const input = receiptInput(d);
  const balance = receiptBalance(input);

  return (
    <div className={s.page}>
      <div className={s.toolbar}>
        <Link href="/bills" className={s.back}>
          ← Bills
        </Link>
        <div className={s.toolbarActions}>
          <ReceiptButtons data={d} compact />
          <button type="button" className={s.printBtn} onClick={() => window.print()}>
            Print / Save PDF
          </button>
        </div>
      </div>

      <article className={s.receipt}>
        <header className={s.header}>
          <div className={s.brand}>
            {d.building.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element -- owner-uploaded logo
              <img src={d.building.logo_url} alt="" className={s.logo} />
            ) : (
              <span className={s.mark}>{d.building.name.slice(0, 1).toUpperCase()}</span>
            )}
            <div>
              <h1 className={s.pg}>{d.building.name}</h1>
              <p className={s.city}>{d.building.city}</p>
            </div>
          </div>
          <div className={s.meta}>
            <p className={s.docType}>Rent receipt</p>
            <p className={s.no}>{receiptNumber(d.payment.receipt_no)}</p>
            <p className={s.date}>{receiptDate(d.payment.paid_on)}</p>
          </div>
        </header>

        <section className={s.amountBox}>
          <p>Amount received</p>
          <strong>{inrExact(d.payment.amount)}</strong>
          <span className={balance > 0 ? s.badgePart : s.badgePaid}>
            {balance > 0 ? 'Part payment' : 'Paid in full'}
          </span>
        </section>

        <dl className={s.rows}>
          <div>
            <dt>Received from</dt>
            <dd>{d.tenant.full_name}</dd>
          </div>
          {d.bedLabel ? (
            <div>
              <dt>Room / bed</dt>
              <dd>{d.bedLabel}</dd>
            </div>
          ) : null}
          <div>
            <dt>For</dt>
            <dd>{receiptMonth(d.invoice.billing_period)} rent</dd>
          </div>
          <div>
            <dt>Payment mode</dt>
            <dd>{paymentModeLabel(d.payment.payment_mode)}</dd>
          </div>
          {d.payment.note ? (
            <div>
              <dt>Reference</dt>
              <dd>{d.payment.note}</dd>
            </div>
          ) : null}
          <div>
            <dt>Bill total</dt>
            <dd>{inrExact(d.invoice.amount)}</dd>
          </div>
          <div>
            <dt>Paid so far</dt>
            <dd>{inrExact(Math.min(d.paidToDate, Number(d.invoice.amount)))}</dd>
          </div>
          <div className={s.balanceRow}>
            <dt>Balance due</dt>
            <dd>{inrExact(balance)}</dd>
          </div>
        </dl>

        <footer className={s.footer}>
          <p>This is a computer-generated receipt and does not need a signature.</p>
          <p className={s.powered}>Generated with RunMyPG · runmypg.in</p>
        </footer>
      </article>
    </div>
  );
}
