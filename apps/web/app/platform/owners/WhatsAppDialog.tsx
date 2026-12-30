'use client';

import {
  ownerWhatsAppMessage,
  STAGE_LABEL,
  whatsappStage,
  whatsappUrl,
  type OwnerWhatsAppInput,
  type WhatsAppLang,
} from '@/lib/owner-whatsapp';
import { MessageCircle, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import styles from './checkin-email.module.css';

export function WhatsAppDialog({
  ownerLabel,
  phone10,
  input,
  onClose,
  onOpened,
}: {
  ownerLabel: string;
  phone10: string;
  input: OwnerWhatsAppInput;
  onClose: () => void;
  onOpened: () => void;
}) {
  const [lang, setLang] = useState<WhatsAppLang>('en');
  const [text, setText] = useState(() => ownerWhatsAppMessage(input, 'en'));
  const stage = whatsappStage(input);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const switchLang = (next: WhatsAppLang) => {
    setLang(next);
    setText(ownerWhatsAppMessage(input, next));
  };

  const open = () => {
    window.open(whatsappUrl(phone10, text.trim()), '_blank', 'noopener,noreferrer');
    onOpened();
    onClose();
  };

  return (
    <div className={styles.backdrop} onClick={onClose}>
      <div className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="wa-title" onClick={(e) => e.stopPropagation()}>
        <header className={styles.head}>
          <div>
            <h2 id="wa-title">WhatsApp message</h2>
            <p>
              To <strong>{ownerLabel}</strong> · +91 {phone10}. Opens WhatsApp with this text — you press send there.
            </p>
          </div>
          <button type="button" className={styles.close} onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </header>

        <div className={styles.scroll}>
          <section className={styles.insight}>
            <div className={styles.stageRow}>
              <span className={styles.stage} data-tone={stage === 'using' ? 'green' : stage === 'property' ? 'red' : 'ochre'}>
                {STAGE_LABEL[stage]}
              </span>
            </div>
          </section>

          <div className={styles.tabs} role="tablist">
            {(
              [
                ['en', 'English'],
                ['hi', 'Hinglish'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={lang === key}
                className={lang === key ? styles.tabOn : styles.tab}
                onClick={() => switchLang(key)}
              >
                {label}
              </button>
            ))}
          </div>

          <label className={styles.field}>
            <span>Message</span>
            <textarea value={text} rows={11} maxLength={2000} onChange={(e) => setText(e.target.value)} />
            <small>Edit anything. Switching language resets the text.</small>
          </label>
        </div>

        <footer className={styles.foot}>
          <button type="button" className={styles.ghost} onClick={onClose}>
            Cancel
          </button>
          <button type="button" className={styles.primary} disabled={text.trim().length < 10} onClick={open}>
            <MessageCircle size={15} /> Open in WhatsApp
          </button>
        </footer>
      </div>
    </div>
  );
}
