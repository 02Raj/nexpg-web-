import { prettyPostDate } from '@/content/blog';
import { isTranslationHydrationIssue } from '@/lib/issue-log';

jest.mock('@/lib/supabase/client', () => ({ getSupabase: jest.fn() }));

const REACT_418 = 'Uncaught Error: Minified React error #418; visit https://react.dev/errors/418?args[]=text&args[]=';

describe('hydration errors', () => {
  beforeEach(() => {
    document.documentElement.lang = 'en-IN';
    document.documentElement.className = '';
    document.body.innerHTML = '';
  });

  it('still logs a mismatch on an untranslated page', () => {
    expect(isTranslationHydrationIssue(REACT_418)).toBe(false);
  });
  it('skips it when Edge or Chrome translated the page', () => {
    document.body.innerHTML = '<h1 _msttexthash="123">अनुवाद</h1>';
    expect(isTranslationHydrationIssue(REACT_418)).toBe(true);
    document.body.innerHTML = '';
    document.documentElement.className = 'translated-ltr';
    expect(isTranslationHydrationIssue(REACT_418)).toBe(true);
  });
  it('never hides other errors on a translated page', () => {
    document.documentElement.lang = 'hi';
    expect(isTranslationHydrationIssue('Could not create account')).toBe(false);
  });
  it('formats blog dates the same in every browser', () => {
    expect(prettyPostDate('2026-09-05')).toBe('5 Sep 2026');
  });
});
