'use client';

import { toast } from '@/lib/toast';
import { useMemo, useState } from 'react';
import s from '../tools.module.css';

export function ProfitCalculatorClient() {
  const [totalBeds, setTotalBeds] = useState('50');
  const [avgRent, setAvgRent] = useState('7500');
  const [occupancyPct, setOccupancyPct] = useState('85');
  const [buildingRent, setBuildingRent] = useState('120000');
  const [foodPerBed, setFoodPerBed] = useState('2200');
  const [staffSalary, setStaffSalary] = useState('35000');
  const [utilitiesCost, setUtilitiesCost] = useState('25000');

  const calc = useMemo(() => {
    const beds = Math.max(1, Number(totalBeds) || 0);
    const rent = Math.max(0, Number(avgRent) || 0);
    const occ = Math.min(100, Math.max(0, Number(occupancyPct) || 0));
    const occupiedBeds = Math.round((beds * occ) / 100);

    const monthlyRevenue = occupiedBeds * rent;
    const fixedCosts =
      Math.max(0, Number(buildingRent) || 0) +
      Math.max(0, Number(staffSalary) || 0) +
      Math.max(0, Number(utilitiesCost) || 0);
    const variablePerBed = Math.max(0, Number(foodPerBed) || 0);
    const totalExpenses = fixedCosts + occupiedBeds * variablePerBed;
    const netMonthlyProfit = monthlyRevenue - totalExpenses;
    const netAnnualProfit = netMonthlyProfit * 12;

    const contributionPerBed = rent - variablePerBed;
    const breakEvenBeds =
      contributionPerBed > 0 ? Math.ceil(fixedCosts / contributionPerBed) : null;
    const breakEvenOccupancy =
      breakEvenBeds !== null ? Math.min(100, Math.round((breakEvenBeds / beds) * 100)) : null;

    return {
      beds,
      occupiedBeds,
      monthlyRevenue,
      totalExpenses,
      netMonthlyProfit,
      netAnnualProfit,
      breakEvenBeds,
      breakEvenOccupancy,
    };
  }, [totalBeds, avgRent, occupancyPct, buildingRent, foodPerBed, staffSalary, utilitiesCost]);

  const summaryText = useMemo(() => {
    return [
      `📊 *PG Profit Estimate (${calc.beds} Beds @ ${occupancyPct}% Occupancy)*`,
      `Occupied Beds: ${calc.occupiedBeds} / ${calc.beds}`,
      `Monthly Revenue: ₹${calc.monthlyRevenue.toLocaleString('en-IN')}`,
      `Monthly Expenses: ₹${calc.totalExpenses.toLocaleString('en-IN')}`,
      `*Net Monthly Profit: ₹${calc.netMonthlyProfit.toLocaleString('en-IN')}*`,
      `Annual Profit: ₹${calc.netAnnualProfit.toLocaleString('en-IN')}`,
      calc.breakEvenBeds !== null
        ? `Break-Even Point: ${calc.breakEvenBeds} beds (${calc.breakEvenOccupancy}% occupancy)`
        : 'Break-Even: Rent per bed must exceed food/variable cost per bed',
    ].join('\n');
  }, [calc, occupancyPct]);

  const copySummary = () => {
    void navigator.clipboard.writeText(summaryText);
    toast.success('Profit calculation copied!');
  };

  return (
    <div className={s.workspace}>
      <div className={s.card}>
        <div className={s.cardHeader}>
          <h2 className={s.cardTitle}>PG Capacity &amp; Monthly Costs</h2>
        </div>

        <div className={s.formGrid}>
          <div>
            <label className={s.fieldLabel}>Total Beds</label>
            <input
              type="number"
              min="1"
              className={s.input}
              value={totalBeds}
              onChange={(e) => setTotalBeds(e.target.value)}
            />
          </div>
          <div>
            <label className={s.fieldLabel}>Avg. Monthly Rent / Bed (₹)</label>
            <input
              type="number"
              min="0"
              className={s.input}
              value={avgRent}
              onChange={(e) => setAvgRent(e.target.value)}
            />
          </div>
          <div className={s.fullWidth}>
            <label className={s.fieldLabel}>Expected Occupancy: {occupancyPct}% ({calc.occupiedBeds} beds)</label>
            <input
              type="range"
              min="10"
              max="100"
              step="5"
              value={occupancyPct}
              onChange={(e) => setOccupancyPct(e.target.value)}
              style={{ width: '100%', accentColor: '#16302b' }}
            />
          </div>
          <div>
            <label className={s.fieldLabel}>Building Lease / Rent (₹/mo)</label>
            <input
              type="number"
              min="0"
              className={s.input}
              value={buildingRent}
              onChange={(e) => setBuildingRent(e.target.value)}
            />
          </div>
          <div>
            <label className={s.fieldLabel}>Food / Mess Cost per Bed (₹/mo)</label>
            <input
              type="number"
              min="0"
              className={s.input}
              value={foodPerBed}
              onChange={(e) => setFoodPerBed(e.target.value)}
            />
          </div>
          <div>
            <label className={s.fieldLabel}>Staff &amp; Housekeeping (₹/mo)</label>
            <input
              type="number"
              min="0"
              className={s.input}
              value={staffSalary}
              onChange={(e) => setStaffSalary(e.target.value)}
            />
          </div>
          <div>
            <label className={s.fieldLabel}>Power, Wi-Fi &amp; Upkeep (₹/mo)</label>
            <input
              type="number"
              min="0"
              className={s.input}
              value={utilitiesCost}
              onChange={(e) => setUtilitiesCost(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className={s.card}>
        <div className={s.cardHeader}>
          <h2 className={s.cardTitle}>Profit &amp; Break-Even Summary</h2>
        </div>

        <div className={s.statGrid}>
          <div className={s.statBox}>
            <p className={s.statLabel}>Monthly Revenue</p>
            <p className={s.statValue}>₹{calc.monthlyRevenue.toLocaleString('en-IN')}</p>
          </div>
          <div className={s.statBox}>
            <p className={s.statLabel}>Monthly Expenses</p>
            <p className={s.statValue}>₹{calc.totalExpenses.toLocaleString('en-IN')}</p>
          </div>
          <div className={s.statBox}>
            <p className={s.statLabel}>Net Monthly Profit</p>
            <p
              className={s.statValue}
              style={{ color: calc.netMonthlyProfit >= 0 ? 'var(--green)' : 'var(--red)' }}
            >
              ₹{calc.netMonthlyProfit.toLocaleString('en-IN')}
            </p>
          </div>
          <div className={s.statBox}>
            <p className={s.statLabel}>Break-Even Occupancy</p>
            <p className={s.statValue}>
              {calc.breakEvenBeds !== null ? `${calc.breakEvenBeds} beds (${calc.breakEvenOccupancy}%)` : 'N/A'}
            </p>
          </div>
        </div>

        <div className={s.previewBox}>{summaryText}</div>

        <div className={s.btnRow}>
          <button type="button" className={s.btnPrimary} onClick={copySummary}>
            Copy Calculation
          </button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(summaryText)}`}
            target="_blank"
            rel="noopener noreferrer"
            className={s.btnWhatsapp}
          >
            Share on WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
}
