export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const ALLOWED_UPLOAD_MIME = new Set(['image/png', 'image/jpeg', 'image/webp']);
export const ALLOWED_UPLOAD_FOLDER = /^\/runmypg\/(logos|uploads)$/;
export const SAFE_UPLOAD_NAME = /^[A-Za-z0-9._-]{1,80}$/;

// Magic-number check: the client-provided Content-Type is not trustworthy.
export function sniffImage(buf: Buffer): string | null {
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return 'image/png';
  }
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString('latin1') === 'RIFF' &&
    buf.subarray(8, 12).toString('latin1') === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

// Only a base64 PNG/JPEG/WebP data URI is accepted; file://, https:// and javascript: are rejected.
export function validateDataUri(value: string): string | null {
  const match = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(value);
  if (!match || !ALLOWED_UPLOAD_MIME.has(match[1])) return null;
  return value;
}

export function dataUriBytes(value: string): number {
  const comma = value.indexOf(',');
  return comma === -1 ? 0 : Buffer.byteLength(value.slice(comma + 1), 'base64');
}
