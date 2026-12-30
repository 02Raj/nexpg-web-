import { isChunkLoadError, reloadOnceForChunkError } from '@/lib/chunk-reload';

describe('isChunkLoadError', () => {
  it.each([
    'Loading chunk 2097 failed.',
    'Loading chunk app/page failed.',
    'Loading CSS chunk 12 failed',
    'Failed to fetch dynamically imported module: https://x/a.js',
  ])('matches %s', (msg) => expect(isChunkLoadError(new Error(msg))).toBe(true));

  it('matches by error name', () => {
    const e = new Error('x');
    e.name = 'ChunkLoadError';
    expect(isChunkLoadError(e)).toBe(true);
  });

  it('ignores other errors', () => {
    expect(isChunkLoadError(new Error('Minified React error #418'))).toBe(false);
  });
});

describe('reloadOnceForChunkError', () => {
  const reload = jest.fn();
  beforeEach(() => {
    reload.mockClear();
    sessionStorage.clear();
  });

  it('reloads once, then not again within a minute', () => {
    const err = new Error('Loading chunk 2097 failed.');
    expect(reloadOnceForChunkError(err, 1_000_000, reload)).toBe(true);
    expect(reloadOnceForChunkError(err, 1_030_000, reload)).toBe(false);
    expect(reloadOnceForChunkError(err, 1_070_000, reload)).toBe(true);
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it('does nothing for other errors', () => {
    expect(reloadOnceForChunkError(new Error('boom'), Date.now(), reload)).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });
});
