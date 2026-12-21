'use client';

import { fetchBuilding, fetchTenantDetail, fetchTenantPayments } from '@/api/nexpg';
import { AuthGate } from '@/components/AuthGate';
import { PageSkeleton } from '@/components/Loading';
import { inrExact, prettyDate, todayIST } from '@/lib/format';
import { billPayUrl, buildStatement, settlementTotals, statementText, whatsAppUrl } from '@nexpg/shared/money-docs';
import { paymentModeLabel } from '@nexpg/shared/receipt';
import { keys } from '@/lib/query';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import r from '../../receipt/[id]/receipt.module.css';
import p from '@/components/payments/payments.module.css';
import s from './statement.module.css';

export default function StatementPage() {
  return (
    <AuthGate>
      <Statement />
    </AuthGate>
  );
}

function Statement() {
  const { id } = useParams<{ id: string }>();
  const detail = useQuery({ queryKey: keys.tenant(id), queryFn: () => fetchTenantDetail(id), enabled: Boolean(id) });
  const payments = useQuery({ queryKey: ['tenant-payments', id], queryFn: () => fetchTenantPayments(id), enabled: Boolean(id) });
  const buildingId = detail.data?.tenant.building_id;
  const building = useQuery({ queryKey: ['building', buildingId], queryFn: () => fetchBuilding(buildingId!), enabled: Boolean(buildingId) });

  if (detail.isLoading || payments.isLoading || building.isLoading) {
    return (
      <div style={{ padding: 32, maxWidth: 720, margin: '0 auto' }}>
        <PageSkeleton variant="compact" />
      </div>
    );
  }
  if (detail.error || !detail.data || !building.data) {
    return (
      <div className={r.page}>
        <p>Statement not found, or you don&apos;t have access to it.</p>
        <Link href="/tenants">Back to tenants</Link>
      </div>
    );
  }

  const { tenant, deposit, invoices, bedLabel } = detail.data;
  const b = building.data;
  const today = todayIST();
  const st = buildStatement(invoices, payments.data ?? []);
  const pending = invoices.filter((i) => i.status === 'pending');
  const payUrl = pending.length === 1 ? billPayUrl(b, pending[0]) : null;
  const wa = whatsAppUrl(
    tenant.phone,
    statementText({ buildingName: b.name, tenantName: tenant.full_name, bedLabel, asOf: today, statement: st, deposit, payUrl }),
  );
  const deductions = deposit?.deductions ?? [];
  const { deducted } = settlementTotals(Number(deposit?.amount ?? 0), deductions);

  return (
    <div className={r.page}>
      <div className={`${r.toolbar} ${s.wide}`}>
        <Link href={`/tenant/${tenant.id}`} className={r.back}>
          ← {tenant.full_name}
        </Link>
        <div className={r.toolbarActions}>
          {wa ? (
            <a href={wa} target="_blank" rel="noopener noreferrer" className={p.waBtn}>
              Send summary on WhatsApp
            </a>
          ) : null}
          <button type="button" className={r.printBtn} onClick={() => window.print()}>
            Print / Save PDF
          </button>
        </div>
      </div>

      <article className={`${r.receipt} ${s.wide}`}>
        <header className={r.header}>
          <div className={r.brand}>
            {b.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element -- owner-uploaded logo
              <img src={b.logo_url} alt="" className={r.logo} />
            ) : (
              <span className={r.mark}>{b.name.slice(0, 1).toUpperCase()}</span>
            )}
            <div>
              <h1 className={r.pg}>{b.name}</h1>
              <p className={r.city}>{b.city}</p>
            </div>
          </div>
          <div className={r.meta}>
            <p className={r.docType}>Account statement</p>
            <p className={s.asOf}>As on {prettyDate(today)}</p>
          </div>
        </header>

        <dl className={r.rows}>
          <div>
            <dt>Tenant</dt>
            <dd>{tenant.full_name}</dd>
          </div>
          {bedLabel ? (
            <div>
              <dt>Room / bed</dt>
              <dd>{bedLabel}</dd>
            </div>
          ) : null}
          <div>
            <dt>Stay</dt>
            <dd>
              From {prettyDate(tenant.join_date)}
              {tenant.vacated_at ? ` to ${prettyDate(tenant.vacated_at.slice(0, 10))}` : ''}
            </dd>
          </div>
        </dl>

        <section className={s.summary}>
          <div>
            <span>Total billed</span>
            <strong>{inrExact(st.billed)}</strong>
          </div>
          <div>
            <span>Total paid</span>
            <strong>{inrExact(st.paid)}</strong>
          </div>
          <div className={st.due > 0 ? s.due : s.clear}>
            <span>Balance due</span>
            <strong>{inrExact(st.due)}</strong>
          </div>
        </section>

        {st.rows.length === 0 ? (
          <p className={s.empty}>No bills yet.</p>
        ) : (
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Details</th>
                  <th className={s.num}>Charged</th>
                  <th className={s.num}>Paid</th>
                  <th className={s.num}>Balance</th>
                </tr>
              </thead>
              <tbody>
                {st.rows.map((row, i) => (
                  <tr key={i}>
                    <td className={s.nowrap}>{prettyDate(row.date)}</td>
                    <td>{row.label}</td>
                    <td className={s.num}>{row.debit ? inrExact(row.debit) : ''}</td>
                    <td className={s.num}>{row.credit ? inrExact(row.credit) : ''}</td>
                    <td className={s.num}>{inrExact(row.balance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {deposit ? (
          <section className={s.deposit}>
            <h2 className={s.h2}>Security deposit</h2>
            <dl className={r.rows}>
              <div>
                <dt>Received</dt>
                <dd>
                  {inrExact(Number(deposit.amount))} on {prettyDate(deposit.received_on ?? tenant.join_date)}
                </dd>
              </div>
              {deposit.status === 'refunded' ? (
                <>
                  {deductions.map((d, i) => (
                    <div key={i}>
                      <dt>Less: {d.label}</dt>
                      <dd>− {inrExact(Number(d.amount))}</dd>
                    </div>
                  ))}
                  {deductions.length ? (
                    <div>
                      <dt>Total deducted</dt>
                      <dd>{inrExact(deducted)}</dd>
                    </div>
                  ) : null}
                  <div className={r.balanceRow}>
                    <dt>
                      Refunded
                      {deposit.refund_mode ? ` by ${paymentModeLabel(deposit.refund_mode)}` : ''}
                      {deposit.refunded_at ? ` on ${prettyDate(deposit.refunded_at.slice(0, 10))}` : ''}
                    </dt>
                    <dd>{inrExact(Number(deposit.refund_amount ?? deposit.amount))}</dd>
                  </div>
                  {deposit.settlement_note ? (
                    <div>
                      <dt>Note</dt>
                      <dd>{deposit.settlement_note}</dd>
                    </div>
                  ) : null}
                </>
              ) : (
                <div className={r.balanceRow}>
                  <dt>Status</dt>
                  <dd>{deposit.status === 'refund_due' ? 'Refund due' : 'Held, refundable at move-out'}</dd>
                </div>
              )}
            </dl>
          </section>
        ) : null}

        <footer className={r.footer}>
          <p>This is a computer-generated statement and does not need a signature.</p>
          <p className={r.powered}>Generated with RunMyPG · runmypg.in</p>
        </footer>
      </article>
    </div>
  );
}
