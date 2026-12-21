'use client';

import { useState } from 'react';
import s from './pay.module.css';

export function CopyUpi({ upiId, payee }: { upiId: string; payee: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className={s.upiRow}>
      <div>
        <span>UPI ID · {payee}</span>
        <strong>{upiId}</strong>
      </div>
      <button
        type="button"
        className={s.copyBtn}
        onClick={() =>
          navigator.clipboard.writeText(upiId).then(
            () => {
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            },
            () => setCopied(false),
          )
        }
      >
        {copied ? 'Copied' : 'Copy'}
      </button>
    </div>
  );
}
