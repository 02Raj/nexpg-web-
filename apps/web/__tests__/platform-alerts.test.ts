import { newAlertsMessage } from '@/hooks/usePlatformAlerts';

jest.mock('@/lib/supabase/client', () => ({ getSupabase: jest.fn() }));
jest.mock('@/lib/toast', () => ({ toast: { success: jest.fn() } }));

describe('newAlertsMessage', () => {
  it('says what arrived since the last check', () => {
    expect(newAlertsMessage({ feedback: 1, contact: 0 }, { feedback: 3, contact: 1 })).toBe(
      '2 new owner feedback · 1 new contact message',
    );
  });
  it('stays quiet when nothing new came in (or items were read)', () => {
    expect(newAlertsMessage({ feedback: 3, contact: 1 }, { feedback: 3, contact: 1 })).toBeNull();
    expect(newAlertsMessage({ feedback: 3, contact: 1 }, { feedback: 1, contact: 0 })).toBeNull();
  });
});
