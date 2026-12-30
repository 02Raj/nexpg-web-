/**
 * After a deploy, a tab opened earlier still asks for the old build's JS files, which no longer exist
 * ("Loading chunk 2097 failed"). Retrying in place cannot help; a full reload fetches the new build.
 * Reload at most once a minute so a real network outage does not loop.
 */
const KEY = 'runmypg-chunk-reload-at';

export function isChunkLoadError(error: unknown): boolean {
  const name = error instanceof Error ? error.name : '';
  const message = error instanceof Error ? error.message : typeof error === 'string' ? error : '';
  return name === 'ChunkLoadError' || /loading (css )?chunk [\w/.-]+ failed|failed to fetch dynamically imported module/i.test(message);
}

/** True when a reload was started; the caller should then skip logging the error. */
export function reloadOnceForChunkError(error: unknown, now = Date.now(), reload = () => window.location.reload()): boolean {
  if (typeof window === 'undefined' || !isChunkLoadError(error)) return false;
  try {
    const last = Number(window.sessionStorage.getItem(KEY) ?? 0);
    if (now - last < 60_000) return false;
    window.sessionStorage.setItem(KEY, String(now));
  } catch {
    return false;
  }
  reload();
  return true;
}
