'use client';

import { useMemo, useState } from 'react';
import s from '../tools.module.css';

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function DepositSettlementClient() {
  const [pgName, setPgName] = useState('Shree Balaji Residency PG');
  const [ownerName, setOwnerName] = useState('Rajesh Sharma');
  const [tenantName, setTenantName] = useState('Aman Verma');
  const [roomBed, setRoomBed] = useState('Room 102 · Bed B');
  const [moveOutDate, setMoveOutDate] = useState(todayIso());
  const [securityDeposit, setSecurityDeposit] = useState('15000');
  const [pendingRent, setPendingRent] = useState('0');
  const [electricityDue, setElectricityDue] = useState('620');
  const [noticeDeduction, setNoticeDeduction] = useState('0');
  const [damageDeduction, setDamageDeduction] = useState('500');
  const [refundMode, setRefundMode] = useState('UPI');

  const calc = useMemo(() => {
    const dep = Math.max(0, Number(securityDeposit) || 0);
    const rent = Math.max(0, Number(pendingRent) || 0);
    const elec = Math.max(0, Number(electricityDue) || 0);
    const notice = Math.max(0, Number(noticeDeduction) || 0);
    const damage = Math.max(0, Number(damageDeduction) || 0);
    const totalDeductions = rent + elec + notice + damage;
    const netSettlement = dep - totalDeductions;
    return { dep, rent, elec, notice, damage, totalDeductions, netSettlement };
  }, [securityDeposit, pendingRent, electricityDue, noticeDeduction, damageDeduction]);

  const whatsappText = useMemo(() => {
    const netLine =
      calc.netSettlement >= 0
        ? `*Net Refundable to Tenant: ₹${calc.netSettlement.toLocaleString('en-IN')}* (via ${refundMode})`
        : `*Balance Payable by Tenant: ₹${Math.abs(calc.netSettlement).toLocaleString('en-IN')}*`;

    return [
      `*Move-Out Settlement Slip — ${pgName || 'PG'}*`,
      `Tenant: ${tenantName} (${roomBed})`,
      `Move-Out Date: ${moveOutDate}`,
      `Security Deposit Held: ₹${calc.dep.toLocaleString('en-IN')}`,
      calc.rent > 0 ? `Less Pending Rent: -₹${calc.rent.toLocaleString('en-IN')}` : null,
      calc.elec > 0 ? `Less Electricity Due: -₹${calc.elec.toLocaleString('en-IN')}` : null,
      calc.notice > 0 ? `Less Notice Shortfall: -₹${calc.notice.toLocaleString('en-IN')}` : null,
      calc.damage > 0 ? `Less Cleaning/Damage: -₹${calc.damage.toLocaleString('en-IN')}` : null,
      `Total Deductions: ₹${calc.totalDeductions.toLocaleString('en-IN')}`,
      netLine,
      '',
      `Settled by ${ownerName || pgName}`,
    ]
      .filter(Boolean)
      .join('\n');
  }, [pgName, tenantName, roomBed, moveOutDate, calc, refundMode, ownerName]);

  return (
    <div className={s.workspace}>
      <div className={`${s.card} ${s.noPrint}`}>
        <div className={s.cardHeader}>
          <h2 className={s.cardTitle}>Deposit &amp; Deductions</h2>
        </div>

        <div className={s.formGrid}>
          <div className={s.fullWidth}>
            <label className={s.fieldLabel}>PG / Hostel Name</label>
            <input className={s.input} value={pgName} onChange={(e) => setPgName(e.target.value)} />
          </div>
          <div>
            <label className={s.fieldLabel}>Owner / Manager</label>
            <input className={s.input} value={ownerName} onChange={(e) => setOwnerName(e.target.value)} />
          </div>
          <div>
            <label className={s.fieldLabel}>Move-Out Date</label>
            <input
              type="date"
              className={s.input}
              value={moveOutDate}
              onChange={(e) => setMoveOutDate(e.target.value)}
            />
          </div>
          <div>
            <label className={s.fieldLabel}>Tenant Name</label>
            <input className={s.input} value={tenantName} onChange={(e) => setTenantName(e.target.value)} />
          </div>
          <div>
            <label className={s.fieldLabel}>Room &amp; Bed</label>
            <input className={s.input} value={roomBed} onChange={(e) => setRoomBed(e.target.value)} />
          </div>
          <div className={s.fullWidth}>
            <label className={s.fieldLabel}>Security Deposit Held (₹)</label>
            <input
              type="number"
              min="0"
              className={s.input}
              value={securityDeposit}
              onChange={(e) => setSecurityDeposit(e.target.value)}
            />
          </div>
          <div>
            <label className={s.fieldLabel}>Pending / Pro-Rata Rent (₹)</label>
            <input
              type="number"
              min="0"
              className={s.input}
              value={pendingRent}
              onChange={(e) => setPendingRent(e.target.value)}
            />
          </div>
          <div>
            <label className={s.fieldLabel}>Electricity Due (₹)</label>
            <input
              type="number"
              min="0"
              className={s.input}
              value={electricityDue}
              onChange={(e) => setElectricityDue(e.target.value)}
            />
          </div>
          <div>
            <label className={s.fieldLabel}>Notice Period Deduction (₹)</label>
            <input
              type="number"
              min="0"
              className={s.input}
              value={noticeDeduction}
              onChange={(e) => setNoticeDeduction(e.target.value)}
            />
          </div>
          <div>
            <label className={s.fieldLabel}>Cleaning / Damage (₹)</label>
            <input
              type="number"
              min="0"
              className={s.input}
              value={damageDeduction}
              onChange={(e) => setDamageDeduction(e.target.value)}
            />
          </div>
          <div className={s.fullWidth}>
            <label className={s.fieldLabel}>Refund Mode</label>
            <select className={s.select} value={refundMode} onChange={(e) => setRefundMode(e.target.value)}>
              <option value="UPI">UPI</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Cash">Cash</option>
            </select>
          </div>
        </div>

        <div className={s.btnRow}>
          <button type="button" className={s.btnPrimary} onClick={() => window.print()}>
            Print / Save Settlement PDF
          </button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(whatsappText)}`}
            target="_blank"
            rel="noopener noreferrer"
            className={s.btnWhatsapp}
          >
            Send on WhatsApp
          </a>
        </div>
      </div>

      <div className={s.card}>
        <div className={`${s.cardHeader} ${s.noPrint}`}>
          <h2 className={s.cardTitle}>Final Move-Out Settlement Slip</h2>
        </div>

        <div className={s.receiptPaper}>
          <div className={s.receiptTop}>
            <div>
              <p style={{ margin: '0 0 2px', fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', color: '#a8621f' }}>
                MOVE-OUT SETTLEMENT
              </p>
              <h3 style={{ margin: '0 0 4px', fontSize: 20, fontFamily: 'Georgia, serif' }}>{pgName || 'PG Name'}</h3>
            </div>
            <div style={{ textAlign: 'right', fontSize: 12 }}>
              <div><strong>Move-Out:</strong> {moveOutDate}</div>
              <div><strong>Mode:</strong> {refundMode}</div>
            </div>
          </div>

          <div className={s.receiptMetaGrid}>
            <div>
              <span style={{ color: '#5f716d' }}>Tenant:</span>
              <br />
              <strong>{tenantName || '—'}</strong>
            </div>
            <div>
              <span style={{ color: '#5f716d' }}>Room / Bed:</span>
              <br />
              <strong>{roomBed || '—'}</strong>
            </div>
          </div>

          <table className={s.receiptTable}>
            <thead>
              <tr>
                <th>Particulars</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Security Deposit Held</td>
                <td>₹{calc.dep.toLocaleString('en-IN')}</td>
              </tr>
              {calc.rent > 0 ? (
                <tr>
                  <td>Less: Pending / Pro-Rata Rent</td>
                  <td>-₹{calc.rent.toLocaleString('en-IN')}</td>
                </tr>
              ) : null}
              {calc.elec > 0 ? (
                <tr>
                  <td>Less: Electricity Sub-Meter Due</td>
                  <td>-₹{calc.elec.toLocaleString('en-IN')}</td>
                </tr>
              ) : null}
              {calc.notice > 0 ? (
                <tr>
                  <td>Less: Notice Period Shortfall</td>
                  <td>-₹{calc.notice.toLocaleString('en-IN')}</td>
                </tr>
              ) : null}
              {calc.damage > 0 ? (
                <tr>
                  <td>Less: Cleaning / Damage Charges</td>
                  <td>-₹{calc.damage.toLocaleString('en-IN')}</td>
                </tr>
              ) : null}
              <tr className={s.receiptTotalRow}>
                <td>{calc.netSettlement >= 0 ? 'Net Refundable to Tenant' : 'Balance Payable by Tenant'}</td>
                <td style={{ color: calc.netSettlement >= 0 ? '#3c7a5e' : '#b8433d' }}>
                  ₹{Math.abs(calc.netSettlement).toLocaleString('en-IN')}
                </td>
              </tr>
            </tbody>
          </table>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 28, fontSize: 12, color: '#5f716d' }}>
            <div>
              <strong style={{ color: '#16302b' }}>{tenantName || 'Tenant'}</strong>
              <div>Tenant Signature</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <strong style={{ color: '#16302b' }}>{ownerName || 'Owner'}</strong>
              <div>Owner / Authorised Signatory</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
