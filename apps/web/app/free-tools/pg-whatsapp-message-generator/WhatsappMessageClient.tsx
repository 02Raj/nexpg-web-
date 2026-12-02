'use client';

import { toast } from '@/lib/toast';
import { useMemo, useState } from 'react';
import s from '../tools.module.css';

type Category = 'rent_due' | 'overdue' | 'electricity' | 'notice' | 'rules';
type Language = 'en' | 'hinglish' | 'hi';

const CATEGORIES: { id: Category; label: string }[] = [
  { id: 'rent_due', label: 'Rent Due' },
  { id: 'overdue', label: 'Overdue Follow-up' },
  { id: 'electricity', label: 'Electricity Bill' },
  { id: 'notice', label: 'Move-Out Notice' },
  { id: 'rules', label: 'PG Rules' },
];

export function WhatsappMessageClient() {
  const [category, setCategory] = useState<Category>('rent_due');
  const [language, setLanguage] = useState<Language>('hinglish');
  const [tenantName, setTenantName] = useState('Aman');
  const [pgName, setPgName] = useState('Shree Balaji PG');
  const [amount, setAmount] = useState('7500');
  const [dueDate, setDueDate] = useState('5th of this month');
  const [upiId, setUpiId] = useState('shreebalajipg@upi');

  const message = useMemo(() => {
    const t = tenantName || 'Tenant';
    const pg = pgName || 'PG';
    const amt = `₹${(Number(amount) || 0).toLocaleString('en-IN')}`;
    const due = dueDate || '5th';
    const upi = upiId || '[Your UPI ID]';

    const templates: Record<Category, Record<Language, string>> = {
      rent_due: {
        en: `Hi ${t},\n\nGentle reminder that your monthly PG rent of ${amt} for ${pg} is due by ${due}.\n\nYou can pay via UPI: ${upi} and share a screenshot here once done.\n\nThank you,\n${pg}`,
        hinglish: `Namaste ${t} 🙏\n\nReminder hai ki ${pg} ka aapka monthly rent ${amt} (${due} tak) due hai.\n\nAap UPI (${upi}) par pay karke screenshot share kar sakte hain.\n\nDhanyavaad,\n${pg}`,
        hi: `नमस्ते ${t} 🙏\n\nयह सूचित किया जाता है कि ${pg} का आपका मासिक किराया ${amt} (${due} तक) देय है।\n\nकृपया UPI (${upi}) पर भुगतान करके स्क्रीनशॉट भेज दें।\n\nधन्यवाद,\n${pg}`,
      },
      overdue: {
        en: `Hello ${t},\n\nYour PG rent of ${amt} for ${pg} is now overdue (due date: ${due}). Kindly clear the payment today via UPI: ${upi} or let me know if there is any issue.\n\nRegards,\n${pg}`,
        hinglish: `Hello ${t},\n\n${pg} ka aapka ${amt} rent (${due} due date) abhi pending hai. Kripya aaj UPI (${upi}) se clear kar dein ya koi issue ho toh call karein.\n\nThanks,\n${pg}`,
        hi: `नमस्ते ${t},\n\n${pg} का आपका बकाया किराया ${amt} (अंतिम तिथि: ${due}) अभी तक प्राप्त नहीं हुआ है। कृपया आज ही UPI (${upi}) द्वारा भुगतान करें।\n\nधन्यवाद,\n${pg}`,
      },
      electricity: {
        en: `Hi ${t},\n\nYour room electricity sub-meter share for this month at ${pg} is ${amt}. Please pay along with your rent via UPI: ${upi}.\n\nThank you!`,
        hinglish: `Hi ${t},\n\nIs mahine ka aapke room ka electricity sub-meter bill share ${amt} aaya hai. Kripya rent ke saath UPI (${upi}) par pay kar dein.\n\n— ${pg}`,
        hi: `नमस्ते ${t},\n\nइस महीने का आपके कमरे का बिजली बिल हिस्सा ${amt} है। कृपया इसे किराए के साथ UPI (${upi}) पर जमा करें।\n\n— ${pg}`,
      },
      notice: {
        en: `Hi ${t},\n\nYour move-out notice at ${pg} has been noted. Security deposit settlement (after final electricity & notice check) will be processed on your move-out date.\n\nThank you,\n${pg}`,
        hinglish: `Hi ${t},\n\n${pg} mein aapka move-out notice note kar liya gaya hai. Final electricity aur room check ke baad aapka security deposit refund process kar diya jaayega.\n\n— ${pg}`,
        hi: `नमस्ते ${t},\n\n${pg} से आपके खाली करने की सूचना दर्ज कर ली गई है। अंतिम बिजली बिल और कमरे की जांच के बाद आपका सिक्योरिटी डिपॉजिट वापस कर दिया जाएगा।\n\n— ${pg}`,
      },
      rules: {
        en: `Dear Residents (${pg}),\n\nQuick reminder: Please keep main gate locked after 10:30 PM, switch off AC/lights when leaving the room, and inform in advance for visitors.\n\nThanks for cooperating!`,
        hinglish: `Sabhi residents (${pg}) se request hai 🙏\n\nKripya raat 10:30 PM ke baad main gate lock rakhein, room se nikalte waqt AC/lights band karein, aur guest aane par pehle inform karein.\n\nDhanyavaad!`,
        hi: `सभी निवासियों (${pg}) से अनुरोध है 🙏\n\nकृपया रात 10:30 बजे के बाद मुख्य द्वार बंद रखें, कमरा छोड़ते समय AC/लाइट बंद करें और किसी अतिथि के आने पर पहले सूचित करें।\n\nधन्यवाद!`,
      },
    };

    return templates[category][language];
  }, [category, language, tenantName, pgName, amount, dueDate, upiId]);

  const copyMsg = () => {
    void navigator.clipboard.writeText(message);
    toast.success('Message copied!');
  };

  return (
    <div className={s.workspace}>
      <div className={s.card}>
        <div className={s.cardHeader}>
          <h2 className={s.cardTitle}>Customize Message</h2>
        </div>

        <div style={{ marginBottom: 14 }}>
          <label className={s.fieldLabel}>Message Type</label>
          <div className={s.pillRow}>
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`${s.pill} ${category === c.id ? s.pillActive : ''}`}
                onClick={() => setCategory(c.id)}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ marginBottom: 16 }}>
          <label className={s.fieldLabel}>Language</label>
          <div className={s.pillRow}>
            {(
              [
                ['hinglish', 'Hinglish'],
                ['en', 'English'],
                ['hi', 'Hindi (हिंदी)'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={`${s.pill} ${language === id ? s.pillActive : ''}`}
                onClick={() => setLanguage(id)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className={s.formGrid}>
          <div>
            <label className={s.fieldLabel}>Tenant Name</label>
            <input className={s.input} value={tenantName} onChange={(e) => setTenantName(e.target.value)} />
          </div>
          <div>
            <label className={s.fieldLabel}>PG / Hostel Name</label>
            <input className={s.input} value={pgName} onChange={(e) => setPgName(e.target.value)} />
          </div>
          <div>
            <label className={s.fieldLabel}>Amount (₹)</label>
            <input className={s.input} type="number" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </div>
          <div>
            <label className={s.fieldLabel}>Due Date / Month</label>
            <input className={s.input} value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>
          <div className={s.fullWidth}>
            <label className={s.fieldLabel}>Your UPI ID</label>
            <input className={s.input} value={upiId} onChange={(e) => setUpiId(e.target.value)} />
          </div>
        </div>
      </div>

      <div className={s.card}>
        <div className={s.cardHeader}>
          <h2 className={s.cardTitle}>Ready-to-Send WhatsApp Message</h2>
        </div>

        <div className={s.previewBox}>{message}</div>

        <div className={s.btnRow}>
          <button type="button" className={s.btnPrimary} onClick={copyMsg}>
            Copy Message
          </button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(message)}`}
            target="_blank"
            rel="noopener noreferrer"
            className={s.btnWhatsapp}
          >
            Open in WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
}
