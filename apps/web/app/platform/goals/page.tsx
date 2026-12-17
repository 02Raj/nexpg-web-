'use client';

import { fetchPlatformDashboard } from '@/api/platform-admin';
import { PageSkeleton } from '@/components/Loading';
import { keys } from '@/lib/query';
import {
  goalProgress,
  goalsMet,
  goalValues,
  MONETIZATION_GOALS,
  roughMonthlyRevenue,
} from '@/lib/monetization-goals';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Circle, Minus, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import s from './goals.module.css';

const PRICE_YES_KEY = 'runmypg_goal_price_yes_v1';

export default function PlatformGoalsPage() {
  const q = useQuery({ queryKey: keys.platformDashboard, queryFn: fetchPlatformDashboard });
  const [priceYes, setPriceYes] = useState(0);

  useEffect(() => {
    const saved = Number(window.localStorage.getItem(PRICE_YES_KEY));
    if (Number.isFinite(saved) && saved > 0) setPriceYes(saved);
  }, []);

  const changePriceYes = (delta: number) => {
    setPriceYes((prev) => {
      const next = Math.max(0, prev + delta);
      window.localStorage.setItem(PRICE_YES_KEY, String(next));
      return next;
    });
  };

  if (q.isLoading) return <PageSkeleton variant="default" />;

  const values = goalValues(q.data, priceYes);
  const met = goalsMet(values);
  const total = MONETIZATION_GOALS.length;
  const ready = met === total;
  const revenue = roughMonthlyRevenue(values.tenants);

  return (
    <div className={s.page}>
      <section className={`${s.hero} ${ready ? s.heroReady : ''}`}>
        <p className={s.kicker}>Ready to start charging?</p>
        <h2 className={s.heroTitle}>
          {ready ? 'All targets met: you can plan paid plans.' : `${met} of ${total} targets met`}
        </h2>
        <p className={s.heroText}>
          Stay free until every target below is green. Then follow the launch checklist in
          <code> docs/PRICING-AND-MONETIZATION.md</code> (Razorpay KYC, GST, tell existing owners first).
        </p>
        <div className={s.meter} aria-hidden>
          <span style={{ width: `${(met / total) * 100}%` }} />
        </div>
        <p className={s.revenue}>
          Rough revenue if everyone paid today: <strong>₹{revenue.toLocaleString('en-IN')}/month</strong>
          <span> (₹10 × {values.tenants} tenants, before the free plan and ₹499 cap)</span>
        </p>
      </section>

      {q.error ? <p className={s.error}>Could not load live numbers. Showing 0 until the dashboard loads.</p> : null}

      <div className={s.list}>
        {MONETIZATION_GOALS.map((g) => {
          const value = values[g.key];
          const done = value >= g.target;
          const pct = goalProgress(value, g.target);
          return (
            <article key={g.key} className={`${s.goal} ${done ? s.goalDone : ''}`}>
              <div className={s.goalHead}>
                {done ? <CheckCircle2 size={20} className={s.iconDone} /> : <Circle size={20} className={s.iconTodo} />}
                <div className={s.goalText}>
                  <h3>{g.label}</h3>
                  <p>{g.why}</p>
                </div>
                <div className={s.goalNumber}>
                  <strong>{value}</strong>
                  <span>/ {g.target}</span>
                </div>
              </div>
              <div className={s.bar} aria-label={`${Math.round(pct * 100)}%`}>
                <span style={{ width: `${pct * 100}%` }} />
              </div>
              <div className={s.goalFoot}>
                <span>{done ? 'Done' : `${g.target - value} to go`}</span>
                {g.manual ? (
                  <span className={s.counter}>
                    <button type="button" onClick={() => changePriceYes(-1)} aria-label="Remove one" disabled={priceYes === 0}>
                      <Minus size={14} />
                    </button>
                    <button type="button" onClick={() => changePriceYes(1)} aria-label="Add one">
                      <Plus size={14} />
                    </button>
                    <em>Saved in this browser</em>
                  </span>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>

      <p className={s.note}>
        “Using it every week” counts owners who opened RunMyPG on 2 or more days in the last 7, on web or on Android
        (the larger of the two, so it may be a little low; web only counts owners with usage analytics on). Change targets in <code>src/lib/monetization-goals.ts</code>.
      </p>
    </div>
  );
}
