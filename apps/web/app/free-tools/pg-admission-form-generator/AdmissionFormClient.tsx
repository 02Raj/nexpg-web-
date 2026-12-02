'use client';

import { useState } from 'react';
import s from '../tools.module.css';

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

const DEFAULT_RULES = [
  'Monthly rent must be paid on or before the 5th of every month.',
  'Electricity charges are billed as per room sub-meter reading.',
  'Minimum 30 days prior written notice is mandatory before vacating.',
  'Security deposit is refundable at move-out after settling dues & room check.',
  'Main gate closes at 10:30 PM. Visitors are not allowed inside rooms without permission.',
  'Smoking, alcohol, and illegal substances are strictly prohibited on premises.',
].join('\n');

export function AdmissionFormClient() {
  const [pgName, setPgName] = useState('Shree Balaji Residency PG');
  const [pgAddress, setPgAddress] = useState('Plot 14, Landmark City, Kota, Rajasthan');
  const [ownerPhone, setOwnerPhone] = useState('+91 98765 43210');
  const [tenantName, setTenantName] = useState('Aman Verma');
  const [tenantPhone, setTenantPhone] = useState('+91 98111 22334');
  const [guardianName, setGuardianName] = useState('Rakesh Verma');
  const [guardianPhone, setGuardianPhone] = useState('+91 98222 33445');
  const [occupation, setOccupation] = useState('Allen Career Institute / Student');
  const [idType, setIdType] = useState('Aadhaar Card');
  const [idNumber, setIdNumber] = useState('XXXX-XXXX-4821');
  const [roomBed, setRoomBed] = useState('Room 102 · Bed B (2-Sharing)');
  const [moveInDate, setMoveInDate] = useState(todayIso());
  const [monthlyRent, setMonthlyRent] = useState('7500');
  const [securityDeposit, setSecurityDeposit] = useState('15000');
  const [noticePeriod, setNoticePeriod] = useState('30 Days');
  const [rulesText, setRulesText] = useState(DEFAULT_RULES);

  const rules = rulesText
    .split('\n')
    .map((r) => r.trim())
    .filter(Boolean);

  return (
    <div className={s.workspace}>
      <div className={`${s.card} ${s.noPrint}`}>
        <div className={s.cardHeader}>
          <h2 className={s.cardTitle}>Admission Form Details</h2>
        </div>

        <div className={s.formGrid}>
          <div className={s.fullWidth}>
            <label className={s.fieldLabel}>PG / Hostel Name</label>
            <input className={s.input} value={pgName} onChange={(e) => setPgName(e.target.value)} />
          </div>
          <div className={s.fullWidth}>
            <label className={s.fieldLabel}>PG Address</label>
            <input className={s.input} value={pgAddress} onChange={(e) => setPgAddress(e.target.value)} />
          </div>
          <div>
            <label className={s.fieldLabel}>Owner Contact</label>
            <input className={s.input} value={ownerPhone} onChange={(e) => setOwnerPhone(e.target.value)} />
          </div>
          <div>
            <label className={s.fieldLabel}>Move-In Date</label>
            <input
              type="date"
              className={s.input}
              value={moveInDate}
              onChange={(e) => setMoveInDate(e.target.value)}
            />
          </div>
          <div>
            <label className={s.fieldLabel}>Tenant Full Name</label>
            <input className={s.input} value={tenantName} onChange={(e) => setTenantName(e.target.value)} />
          </div>
          <div>
            <label className={s.fieldLabel}>Tenant Mobile</label>
            <input className={s.input} value={tenantPhone} onChange={(e) => setTenantPhone(e.target.value)} />
          </div>
          <div>
            <label className={s.fieldLabel}>Guardian / Parent Name</label>
            <input className={s.input} value={guardianName} onChange={(e) => setGuardianName(e.target.value)} />
          </div>
          <div>
            <label className={s.fieldLabel}>Guardian Mobile</label>
            <input className={s.input} value={guardianPhone} onChange={(e) => setGuardianPhone(e.target.value)} />
          </div>
          <div className={s.fullWidth}>
            <label className={s.fieldLabel}>College / Company / Occupation</label>
            <input className={s.input} value={occupation} onChange={(e) => setOccupation(e.target.value)} />
          </div>
          <div>
            <label className={s.fieldLabel}>ID Proof Type</label>
            <select className={s.select} value={idType} onChange={(e) => setIdType(e.target.value)}>
              <option value="Aadhaar Card">Aadhaar Card</option>
              <option value="PAN Card">PAN Card</option>
              <option value="Driving License">Driving License</option>
              <option value="Passport">Passport</option>
            </select>
          </div>
          <div>
            <label className={s.fieldLabel}>ID Number</label>
            <input className={s.input} value={idNumber} onChange={(e) => setIdNumber(e.target.value)} />
          </div>
          <div>
            <label className={s.fieldLabel}>Room &amp; Bed Allotted</label>
            <input className={s.input} value={roomBed} onChange={(e) => setRoomBed(e.target.value)} />
          </div>
          <div>
            <label className={s.fieldLabel}>Notice Period</label>
            <input className={s.input} value={noticePeriod} onChange={(e) => setNoticePeriod(e.target.value)} />
          </div>
          <div>
            <label className={s.fieldLabel}>Monthly Rent (₹)</label>
            <input
              type="number"
              className={s.input}
              value={monthlyRent}
              onChange={(e) => setMonthlyRent(e.target.value)}
            />
          </div>
          <div>
            <label className={s.fieldLabel}>Security Deposit (₹)</label>
            <input
              type="number"
              className={s.input}
              value={securityDeposit}
              onChange={(e) => setSecurityDeposit(e.target.value)}
            />
          </div>
          <div className={s.fullWidth}>
            <label className={s.fieldLabel}>PG Rules &amp; Terms (1 rule per line)</label>
            <textarea
              rows={5}
              className={s.textarea}
              value={rulesText}
              onChange={(e) => setRulesText(e.target.value)}
            />
          </div>
        </div>

        <div className={s.btnRow}>
          <button type="button" className={s.btnPrimary} onClick={() => window.print()}>
            Print / Save A4 PDF
          </button>
        </div>
      </div>

      <div className={s.card}>
        <div className={`${s.cardHeader} ${s.noPrint}`}>
          <h2 className={s.cardTitle}>A4 Printable Admission Form</h2>
        </div>

        <div className={s.receiptPaper}>
          <div className={s.receiptTop}>
            <div>
              <p style={{ margin: '0 0 2px', fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', color: '#a8621f' }}>
                PG TENANT ADMISSION &amp; RULES FORM
              </p>
              <h3 style={{ margin: '0 0 4px', fontSize: 20, fontFamily: 'Georgia, serif' }}>{pgName || 'PG Name'}</h3>
              <p style={{ margin: 0, fontSize: 12, color: '#5f716d' }}>
                {pgAddress} · {ownerPhone}
              </p>
            </div>
            <div
              style={{
                width: 72,
                height: 84,
                border: '1px dashed #9ca3af',
                borderRadius: 6,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 10,
                color: '#5f716d',
                textAlign: 'center',
                flexShrink: 0,
              }}
            >
              Passport Photo
            </div>
          </div>

          <div className={s.receiptMetaGrid}>
            <div><span style={{ color: '#5f716d' }}>Tenant Name:</span><br /><strong>{tenantName || '—'}</strong></div>
            <div><span style={{ color: '#5f716d' }}>Tenant Phone:</span><br /><strong>{tenantPhone || '—'}</strong></div>
            <div><span style={{ color: '#5f716d' }}>Guardian Name:</span><br /><strong>{guardianName || '—'}</strong></div>
            <div><span style={{ color: '#5f716d' }}>Guardian Phone:</span><br /><strong>{guardianPhone || '—'}</strong></div>
            <div><span style={{ color: '#5f716d' }}>College / Company:</span><br /><strong>{occupation || '—'}</strong></div>
            <div><span style={{ color: '#5f716d' }}>ID ({idType}):</span><br /><strong>{idNumber || '—'}</strong></div>
            <div><span style={{ color: '#5f716d' }}>Room &amp; Bed:</span><br /><strong>{roomBed || '—'}</strong></div>
            <div><span style={{ color: '#5f716d' }}>Move-In Date:</span><br /><strong>{moveInDate}</strong></div>
            <div><span style={{ color: '#5f716d' }}>Monthly Rent:</span><br /><strong>₹{(Number(monthlyRent) || 0).toLocaleString('en-IN')}</strong></div>
            <div><span style={{ color: '#5f716d' }}>Security Deposit / Notice:</span><br /><strong>₹{(Number(securityDeposit) || 0).toLocaleString('en-IN')} · {noticePeriod}</strong></div>
          </div>

          <div style={{ borderTop: '1px solid #d9d4c9', paddingTop: 12, marginTop: 8 }}>
            <p style={{ margin: '0 0 8px', fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Hostel / PG Rules &amp; Declaration
            </p>
            <ol style={{ margin: 0, paddingLeft: 18, fontSize: 12, lineHeight: 1.55, color: '#16302b' }}>
              {rules.map((rule, idx) => (
                <li key={idx} style={{ marginBottom: 4 }}>{rule}</li>
              ))}
            </ol>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 32, fontSize: 12, color: '#5f716d', gap: 12 }}>
            <div>
              <strong style={{ color: '#16302b' }}>________________</strong>
              <div>Tenant Signature</div>
            </div>
            <div>
              <strong style={{ color: '#16302b' }}>________________</strong>
              <div>Guardian Signature</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <strong style={{ color: '#16302b' }}>________________</strong>
              <div>Owner Signature</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
