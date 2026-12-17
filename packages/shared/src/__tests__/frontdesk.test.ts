import {
  docStoragePath,
  docsChecklist,
  enquiriesNeedingAction,
  enquiryCounts,
  enquiryDue,
  enquiryWhatsAppUrl,
  salaryState,
} from '../frontdesk';

const today = '2026-12-17';

describe('enquiryDue', () => {
  it('prefers a booked visit over a follow-up', () => {
    expect(enquiryDue({ status: 'visit_booked', visit_on: today, follow_up_on: '2026-12-01' }, today)).toEqual({
      tone: 'today',
      text: 'Visit today',
    });
  });

  it('flags overdue call-backs and ignores closed enquiries', () => {
    expect(enquiryDue({ status: 'new', visit_on: null, follow_up_on: '2026-12-15' }, today)?.tone).toBe('overdue');
    expect(enquiryDue({ status: 'lost', visit_on: null, follow_up_on: '2026-12-15' }, today)).toBeNull();
    expect(enquiryDue({ status: 'new', visit_on: null, follow_up_on: null }, today)).toBeNull();
  });

  it('orders overdue before today', () => {
    const list = [
      { id: 'a', status: 'new' as const, visit_on: null, follow_up_on: today },
      { id: 'b', status: 'new' as const, visit_on: null, follow_up_on: '2026-12-01' },
      { id: 'c', status: 'new' as const, visit_on: null, follow_up_on: '2026-12-30' },
    ];
    expect(enquiriesNeedingAction(list, today).map((e) => e.id)).toEqual(['b', 'a']);
  });
});

describe('enquiryCounts', () => {
  it('counts open enquiries and conversion of closed ones', () => {
    const c = enquiryCounts([{ status: 'new' }, { status: 'visited' }, { status: 'converted' }, { status: 'lost' }, { status: 'converted' }]);
    expect(c.open).toBe(2);
    expect(c.conversion).toBe(67);
    expect(enquiryCounts([{ status: 'new' }]).conversion).toBeNull();
  });
});

it('builds a WhatsApp link for the enquirer', () => {
  const url = enquiryWhatsAppUrl({ full_name: 'Rahul Kumar', phone: '9876543210', status: 'visit_booked', visit_on: '2026-12-20' }, 'Sunrise PG');
  expect(url.startsWith('https://wa.me/919876543210?text=')).toBe(true);
  expect(decodeURIComponent(url)).toContain('Hi Rahul, this is Sunrise PG. Just confirming your visit on 20 Dec');
});

describe('docsChecklist', () => {
  it('counts ticked or uploaded items as done', () => {
    const c = docsChecklist(['agreement'], ['id_proof']);
    expect(c.done).toBe(2);
    expect(c.complete).toBe(false);
    expect(c.items.find((i) => i.value === 'photo')?.done).toBe(false);
  });

  it('keeps files inside the building/tenant folder', () => {
    const path = docStoragePath('b1', 't1', '../evil', 'application/pdf', 1);
    expect(path.startsWith('b1/t1/other-1-')).toBe(true);
    expect(path.endsWith('.pdf')).toBe(true);
  });
});

describe('salaryState', () => {
  const paid = new Set(['s2']);
  it('is paid, due after pay day, upcoming before it', () => {
    expect(salaryState({ id: 's2', pay_day: 1 }, '2026-12-01', paid, today)).toBe('paid');
    expect(salaryState({ id: 's1', pay_day: 10 }, '2026-12-01', paid, today)).toBe('due');
    expect(salaryState({ id: 's1', pay_day: 25 }, '2026-12-01', paid, today)).toBe('upcoming');
    expect(salaryState({ id: 's1', pay_day: 25 }, '2026-11-01', paid, today)).toBe('due');
  });
});

import { feedbackOwnerStatus, feedbackReplyMailto, feedbackStatusLabel, isOpenFeedback, unseenReplies } from '../feedback';

describe('feedback', () => {
  it('maps legacy read to in progress and labels for owners', () => {
    expect(feedbackStatusLabel('read')).toBe('In progress');
    expect(feedbackOwnerStatus('resolved')).toBe('Fixed');
    expect(isOpenFeedback('read')).toBe(true);
    expect(isOpenFeedback('wont_fix')).toBe(false);
  });

  it('counts unseen replies and builds a reply email', () => {
    expect(unseenReplies([{ admin_reply: 'Done', reply_seen_at: null }, { admin_reply: null, reply_seen_at: null }])).toBe(1);
    const url = feedbackReplyMailto({ owner_email: 'a@b.in', owner_name: 'Ravi Kumar', message: 'Bill button broken' }, 'Fixed now.');
    expect(url?.startsWith('mailto:a@b.in?subject=')).toBe(true);
    expect(decodeURIComponent(url!)).toContain('Hi Ravi,\n\nFixed now.');
    expect(feedbackReplyMailto({ owner_email: null, owner_name: null, message: 'x' }, 'y')).toBeNull();
  });
});
