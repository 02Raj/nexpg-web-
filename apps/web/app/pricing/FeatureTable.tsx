'use client';

import { Check, ChevronDown, Minus } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import type { PricingFeature } from '@/content/pricing';
import p from './pricing.module.css';

const PREVIEW = 10;

export function FeatureTable({ features }: { features: PricingFeature[] }) {
  const [all, setAll] = useState(false);
  const rows = all ? features : features.slice(0, PREVIEW);
  let lastGroup = '';

  return (
    <>
      <div className={p.tableWrap}>
        <table className={p.table}>
          <thead>
            <tr>
              <th scope="col">Feature</th>
              <th scope="col" className={p.colFree}>
                Free plan
              </th>
              <th scope="col">Web</th>
              <th scope="col">Android</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((f) => {
              const head = f.group !== lastGroup;
              lastGroup = f.group;
              return [
                head ? (
                  <tr key={`g-${f.group}`} className={p.groupRow}>
                    <th scope="colgroup" colSpan={4}>
                      {f.group}
                    </th>
                  </tr>
                ) : null,
                <tr key={f.name}>
                  <th scope="row">
                    <Link href={f.href} className={p.featName}>
                      {f.name}
                    </Link>
                    <span className={p.featDetail}>{f.detail}</span>
                  </th>
                  <td className={p.colFree}>
                    <Check size={18} className={p.yes} aria-label="Included" />
                  </td>
                  <td>
                    <Check size={18} className={p.yes} aria-label="On the web" />
                  </td>
                  <td>
                    {f.platforms === 'Web + Android' ? (
                      <Check size={18} className={p.yes} aria-label="On Android" />
                    ) : (
                      <Minus size={18} className={p.no} aria-label="Web only" />
                    )}
                  </td>
                </tr>,
              ];
            })}
          </tbody>
        </table>
      </div>
      {features.length > PREVIEW ? (
        <button type="button" className={p.showAll} onClick={() => setAll(!all)} aria-expanded={all}>
          {all ? 'Show fewer' : `Show all ${features.length} features`}
          <ChevronDown size={16} style={{ transform: all ? 'rotate(180deg)' : undefined }} />
        </button>
      ) : null}
    </>
  );
}
