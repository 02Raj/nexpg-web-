'use client';

import { toast } from '@/lib/toast';
import { useMemo, useState } from 'react';
import s from '../tools.module.css';

export function ElectricityCalculatorClient() {
  const [roomName, setRoomName] = useState('Room 101');
  const [prevReading, setPrevReading] = useState('1240');
  const [currReading, setCurrReading] = useState('1395');
  const [ratePerUnit, setRatePerUnit] = useState('9');
  const [fixedCharge, setFixedCharge] = useState('0');
  const [sharingBeds, setSharingBeds] = useState(3);
  const [monthlyRent, setMonthlyRent] = useState('7500');

  const calc = useMemo(() => {
    const prev = Number(prevReading) || 0;
    const curr = Number(currReading) || 0;
    const rate = Math.max(0, Number(ratePerUnit) || 0);
    const fixed = Math.max(0, Number(fixedCharge) || 0);
    const units = Math.max(0, curr - prev);
    const usageAmount = units * rate;
    const totalRoomBill = usageAmount + fixed;
    const beds = Math.max(1, sharingBeds);
    const perBedElectricity = Math.round(totalRoomBill / beds);
    const rent = Math.max(0, Number(monthlyRent) || 0);
    const totalPerTenant = rent + perBedElectricity;

    return {
      units,
      usageAmount,
      totalRoomBill,
      perBedElectricity,
      totalPerTenant,
      hasReadingError: curr < prev,
    };
  }, [prevReading, currReading, ratePerUnit, fixedCharge, sharingBeds, monthlyRent]);

  const whatsappSummary = useMemo(() => {
    return [
      `⚡ *Electricity Bill — ${roomName || 'PG Room'}*`,
      `Previous Reading: ${prevReading} | Current: ${currReading}`,
      `Units Consumed: *${calc.units} units* @ ₹${ratePerUnit}/unit`,
      Number(fixedCharge) > 0 ? `Fixed/Common Charge: ₹${fixedCharge}` : null,
      `Total Room Bill: ₹${calc.totalRoomBill.toLocaleString('en-IN')} (Split across ${sharingBeds} bed${sharingBeds > 1 ? 's' : ''})`,
      `*Electricity Share per Bed: ₹${calc.perBedElectricity.toLocaleString('en-IN')}*`,
      Number(monthlyRent) > 0
        ? `Monthly Rent (₹${(Number(monthlyRent) || 0).toLocaleString('en-IN')}) + Electricity = *Total ₹${calc.totalPerTenant.toLocaleString('en-IN')}*`
        : null,
    ]
      .filter(Boolean)
      .join('\n');
  }, [roomName, prevReading, currReading, calc, ratePerUnit, fixedCharge, sharingBeds, monthlyRent]);

  const copySummary = () => {
    void navigator.clipboard.writeText(whatsappSummary);
    toast.success('Bill breakdown copied!');
  };

  return (
    <div className={s.workspace}>
      <div className={s.card}>
        <div className={s.cardHeader}>
          <h2 className={s.cardTitle}>Sub-Meter &amp; Room Details</h2>
        </div>

        <div className={s.formGrid}>
          <div className={s.fullWidth}>
            <label className={s.fieldLabel}>Room Name / Number</label>
            <input className={s.input} value={roomName} onChange={(e) => setRoomName(e.target.value)} />
          </div>
          <div>
            <label className={s.fieldLabel}>Previous Reading (kWh)</label>
            <input
              type="number"
              min="0"
              className={s.input}
              value={prevReading}
              onChange={(e) => setPrevReading(e.target.value)}
            />
          </div>
          <div>
            <label className={s.fieldLabel}>Current Reading (kWh)</label>
            <input
              type="number"
              min="0"
              className={s.input}
              value={currReading}
              onChange={(e) => setCurrReading(e.target.value)}
            />
          </div>
          <div>
            <label className={s.fieldLabel}>Rate per Unit (₹)</label>
            <input
              type="number"
              min="0"
              step="0.5"
              className={s.input}
              value={ratePerUnit}
              onChange={(e) => setRatePerUnit(e.target.value)}
            />
          </div>
          <div>
            <label className={s.fieldLabel}>Fixed / Common Charge (₹)</label>
            <input
              type="number"
              min="0"
              className={s.input}
              value={fixedCharge}
              onChange={(e) => setFixedCharge(e.target.value)}
            />
          </div>
          <div className={s.fullWidth}>
            <label className={s.fieldLabel}>Sharing Beds in Room</label>
            <div className={s.pillRow}>
              {[1, 2, 3, 4].map((count) => (
                <button
                  key={count}
                  type="button"
                  className={`${s.pill} ${sharingBeds === count ? s.pillActive : ''}`}
                  onClick={() => setSharingBeds(count)}
                >
                  {count} {count === 1 ? 'Bed (Single)' : 'Sharing'}
                </button>
              ))}
            </div>
          </div>
          <div className={s.fullWidth}>
            <label className={s.fieldLabel}>Monthly Bed Rent (Optional, ₹)</label>
            <input
              type="number"
              min="0"
              className={s.input}
              value={monthlyRent}
              onChange={(e) => setMonthlyRent(e.target.value)}
            />
          </div>
        </div>

        {calc.hasReadingError ? (
          <p style={{ color: 'var(--red)', fontSize: 13, marginTop: 12, marginBottom: 0 }}>
            Current reading should be greater than or equal to previous reading.
          </p>
        ) : null}
      </div>

      <div className={s.card}>
        <div className={s.cardHeader}>
          <h2 className={s.cardTitle}>Calculated Split</h2>
        </div>

        <div className={s.statGrid}>
          <div className={s.statBox}>
            <p className={s.statLabel}>Units Consumed</p>
            <p className={s.statValue}>{calc.units} kWh</p>
          </div>
          <div className={s.statBox}>
            <p className={s.statLabel}>Total Room Bill</p>
            <p className={s.statValue}>₹{calc.totalRoomBill.toLocaleString('en-IN')}</p>
          </div>
          <div className={s.statBox}>
            <p className={s.statLabel}>Electricity / Bed</p>
            <p className={s.statValue}>₹{calc.perBedElectricity.toLocaleString('en-IN')}</p>
          </div>
          <div className={s.statBox}>
            <p className={s.statLabel}>Rent + Electricity / Bed</p>
            <p className={s.statValue}>₹{calc.totalPerTenant.toLocaleString('en-IN')}</p>
          </div>
        </div>

        <p className={s.fieldLabel}>WhatsApp Message Preview</p>
        <div className={s.previewBox}>{whatsappSummary}</div>

        <div className={s.btnRow}>
          <button type="button" className={s.btnPrimary} onClick={copySummary}>
            Copy Breakdown
          </button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(whatsappSummary)}`}
            target="_blank"
            rel="noopener noreferrer"
            className={s.btnWhatsapp}
          >
            Send on WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
}
