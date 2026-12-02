'use client';

import { useMemo, useState } from 'react';
import s from '../tools.module.css';

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function currentMonthLabel() {
  return new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

export function RentReceiptClient() {
  const [pgName, setPgName] = useState('Shree Balaji Residency PG');
  const [pgCity, setPgCity] = useState('Kota, Rajasthan');
  const [ownerName, setOwnerName] = useState('Rajesh Sharma');
  const [tenantName, setTenantName] = useState('Aman Verma');
  const [roomBed, setRoomBed] = useState('Room 102 · Bed B');
  const [rentMonth, setRentMonth] = useState(currentMonthLabel());
  const [receiptNo, setReceiptNo] = useState('RCPT-104');
  const [paymentDate, setPaymentDate] = useState(todayIso());
  const [monthlyRent, setMonthlyRent] = useState('7500');
  const [electricityCharge, setElectricityCharge] = useState('450');
  const [otherCharge, setOtherCharge] = useState('0');
  const [paymentMode, setPaymentMode] = useState('UPI');
  const [txnRef, setTxnRef] = useState('UPI-429188301');

  const totalAmount = useMemo(() => {
    const r = Number(monthlyRent) || 0;
    const e = Number(electricityCharge) || 0;
    const o = Number(otherCharge) || 0;
    return Math.max(0, r + e + o);
  }, [monthlyRent, electricityCharge, otherCharge]);

  const whatsappText = useMemo(() => {
    return [
      `*PG Rent Receipt — ${pgName || 'PG'}*`,
      `Receipt No: ${receiptNo}`,
      `Date: ${paymentDate}`,
      `Tenant: ${tenantName} (${roomBed})`,
      `Period: ${rentMonth}`,
      `Rent: ₹${(Number(monthlyRent) || 0).toLocaleString('en-IN')}`,
      Number(electricityCharge) > 0
        ? `Electricity: ₹${(Number(electricityCharge) || 0).toLocaleString('en-IN')}`
        : null,
      Number(otherCharge) > 0
        ? `Other Charges: ₹${(Number(otherCharge) || 0).toLocaleString('en-IN')}`
        : null,
      `*Total Paid: ₹${totalAmount.toLocaleString('en-IN')}* (${paymentMode}${txnRef ? ` · ${txnRef}` : ''})`,
      '',
      `Received by ${ownerName || pgName}`,
    ]
      .filter(Boolean)
      .join('\n');
  }, [
    pgName,
    receiptNo,
    paymentDate,
    tenantName,
    roomBed,
    rentMonth,
    monthlyRent,
    electricityCharge,
    otherCharge,
    totalAmount,
    paymentMode,
    txnRef,
    ownerName,
  ]);

  const fillSample = () => {
    setPgName('GreenView Boys & Girls PG');
    setPgCity('Koramangala, Bengaluru');
    setOwnerName('Suresh Reddy');
    setTenantName('Priya Nair');
    setRoomBed('Room 204 · Bed 1');
    setRentMonth(currentMonthLabel());
    setReceiptNo(`RCPT-${Math.floor(100 + Math.random() * 900)}`);
    setPaymentDate(todayIso());
    setMonthlyRent('9500');
    setElectricityCharge('620');
    setOtherCharge('0');
    setPaymentMode('UPI');
    setTxnRef('431900284112');
  };

  return (
    <div className={s.workspace}>
      <div className={`${s.card} ${s.noPrint}`}>
        <div className={s.cardHeader}>
          <h2 className={s.cardTitle}>Enter Receipt Details</h2>
          <button type="button" className={s.btnGhost} onClick={fillSample}>
            Fill Sample Data
          </button>
        </div>

        <div className={s.formGrid}>
          <div className={s.fullWidth}>
            <label className={s.fieldLabel}>PG / Hostel Name</label>
            <input className={s.input} value={pgName} onChange={(e) => setPgName(e.target.value)} />
          </div>
          <div>
            <label className={s.fieldLabel}>Owner / Manager Name</label>
            <input className={s.input} value={ownerName} onChange={(e) => setOwnerName(e.target.value)} />
          </div>
          <div>
            <label className={s.fieldLabel}>City / Address</label>
            <input className={s.input} value={pgCity} onChange={(e) => setPgCity(e.target.value)} />
          </div>
          <div>
            <label className={s.fieldLabel}>Tenant Name</label>
            <input className={s.input} value={tenantName} onChange={(e) => setTenantName(e.target.value)} />
          </div>
          <div>
            <label className={s.fieldLabel}>Room &amp; Bed No.</label>
            <input className={s.input} value={roomBed} onChange={(e) => setRoomBed(e.target.value)} />
          </div>
          <div>
            <label className={s.fieldLabel}>Rent Month / Period</label>
            <input className={s.input} value={rentMonth} onChange={(e) => setRentMonth(e.target.value)} />
          </div>
          <div>
            <label className={s.fieldLabel}>Payment Date</label>
            <input
              type="date"
              className={s.input}
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
            />
          </div>
          <div>
            <label className={s.fieldLabel}>Monthly Rent (₹)</label>
            <input
              type="number"
              min="0"
              className={s.input}
              value={monthlyRent}
              onChange={(e) => setMonthlyRent(e.target.value)}
            />
          </div>
          <div>
            <label className={s.fieldLabel}>Electricity Charges (₹)</label>
            <input
              type="number"
              min="0"
              className={s.input}
              value={electricityCharge}
              onChange={(e) => setElectricityCharge(e.target.value)}
            />
          </div>
          <div>
            <label className={s.fieldLabel}>Other Charges (₹)</label>
            <input
              type="number"
              min="0"
              className={s.input}
              value={otherCharge}
              onChange={(e) => setOtherCharge(e.target.value)}
            />
          </div>
          <div>
            <label className={s.fieldLabel}>Receipt No.</label>
            <input className={s.input} value={receiptNo} onChange={(e) => setReceiptNo(e.target.value)} />
          </div>
          <div>
            <label className={s.fieldLabel}>Payment Mode</label>
            <select className={s.select} value={paymentMode} onChange={(e) => setPaymentMode(e.target.value)}>
              <option value="UPI">UPI</option>
              <option value="Cash">Cash</option>
              <option value="Bank Transfer">Bank Transfer</option>
            </select>
          </div>
          <div>
            <label className={s.fieldLabel}>Transaction / Ref ID (Optional)</label>
            <input className={s.input} value={txnRef} onChange={(e) => setTxnRef(e.target.value)} />
          </div>
        </div>

        <div className={s.btnRow}>
          <button type="button" className={s.btnPrimary} onClick={() => window.print()}>
            Print / Save as PDF
          </button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(whatsappText)}`}
            target="_blank"
            rel="noopener noreferrer"
            className={s.btnWhatsapp}
          >
            Share on WhatsApp
          </a>
        </div>
      </div>

      <div className={s.card}>
        <div className={`${s.cardHeader} ${s.noPrint}`}>
          <h2 className={s.cardTitle}>Live Receipt Preview</h2>
          <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>Ready for Print / PDF</span>
        </div>

        <div className={s.receiptPaper}>
          <div className={s.receiptTop}>
            <div>
              <p style={{ margin: '0 0 2px', fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', color: '#a8621f' }}>
                RENT RECEIPT
              </p>
              <h3 style={{ margin: '0 0 4px', fontSize: 20, fontFamily: 'Georgia, serif' }}>{pgName || 'PG Name'}</h3>
              <p style={{ margin: 0, fontSize: 12, color: '#5f716d' }}>{pgCity}</p>
            </div>
            <div style={{ textAlign: 'right', fontSize: 12 }}>
              <div><strong>No:</strong> {receiptNo}</div>
              <div><strong>Date:</strong> {paymentDate}</div>
            </div>
          </div>

          <div className={s.receiptMetaGrid}>
            <div>
              <span style={{ color: '#5f716d' }}>Received From:</span>
              <br />
              <strong>{tenantName || '—'}</strong>
            </div>
            <div>
              <span style={{ color: '#5f716d' }}>Room / Bed:</span>
              <br />
              <strong>{roomBed || '—'}</strong>
            </div>
            <div>
              <span style={{ color: '#5f716d' }}>Rent Period:</span>
              <br />
              <strong>{rentMonth || '—'}</strong>
            </div>
            <div>
              <span style={{ color: '#5f716d' }}>Payment Mode:</span>
              <br />
              <strong>
                {paymentMode}
                {txnRef ? ` (${txnRef})` : ''}
              </strong>
            </div>
          </div>

          <table className={s.receiptTable}>
            <thead>
              <tr>
                <th>Description</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Monthly PG Rent ({rentMonth})</td>
                <td>₹{(Number(monthlyRent) || 0).toLocaleString('en-IN')}</td>
              </tr>
              {Number(electricityCharge) > 0 ? (
                <tr>
                  <td>Electricity Sub-Meter Charges</td>
                  <td>₹{(Number(electricityCharge) || 0).toLocaleString('en-IN')}</td>
                </tr>
              ) : null}
              {Number(otherCharge) > 0 ? (
                <tr>
                  <td>Other / Maintenance Charges</td>
                  <td>₹{(Number(otherCharge) || 0).toLocaleString('en-IN')}</td>
                </tr>
              ) : null}
              <tr className={s.receiptTotalRow}>
                <td>Total Received</td>
                <td>₹{totalAmount.toLocaleString('en-IN')}</td>
              </tr>
            </tbody>
          </table>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 24, fontSize: 12, color: '#5f716d' }}>
            <span>Generated free via runmypg.in</span>
            <div style={{ textAlign: 'right' }}>
              <strong style={{ color: '#16302b' }}>{ownerName || 'Owner'}</strong>
              <div>Authorised Signatory</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
