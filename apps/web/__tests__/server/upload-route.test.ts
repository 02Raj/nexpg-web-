import { POST } from '../../app/api/upload/route';
import { sniffImage } from '../../src/lib/upload-validation';

const mockGetUser = jest.fn();
const mockRoleLookup = jest.fn();
const mockUpload = jest.fn();

jest.mock('../../src/lib/supabase/server', () => ({
  createClient: async () => ({ auth: { getUser: mockGetUser } }),
}));

jest.mock('@/lib/imagekit', () => ({
  uploadToImageKit: (...args: unknown[]) => mockUpload(...args),
}));

jest.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    from: () => ({
      select: () => ({
        eq: () => ({ maybeSingle: async () => mockRoleLookup() }),
      }),
    }),
  }),
}));

const PNG = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.alloc(16),
]);
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(16)]);
const WEBP = Buffer.concat([
  Buffer.from('RIFF', 'latin1'),
  Buffer.alloc(4),
  Buffer.from('WEBP', 'latin1'),
  Buffer.alloc(8),
]);
const GIF = Buffer.from('GIF89a------', 'latin1');

function jsonRequest(body: unknown) {
  return new Request('http://localhost/api/upload', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

function multipartRequest(file: Blob, folder = '/runmypg/logos', name = 'logo.png') {
  const form = new FormData();
  form.append('file', file, name);
  form.append('folder', folder);
  return new Request('http://localhost/api/upload', { method: 'POST', body: form });
}

const asOwner = () => mockRoleLookup.mockResolvedValue({ data: { role: 'owner' } });
const asTenant = () => mockRoleLookup.mockResolvedValue({ data: { role: 'tenant' } });

beforeEach(() => {
  jest.clearAllMocks();
  mockUpload.mockResolvedValue({ fileId: 'f1', url: 'https://cdn/x.png' });
  delete process.env.NEXT_PUBLIC_PLATFORM_ADMIN_EMAILS;
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://test.supabase.co';
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key';
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  mockGetUser.mockResolvedValue({ data: { user: { id: 'u1', email: 'owner@x.com' } } });
  asOwner();
});

describe('sniffImage (MIME from bytes, not client header)', () => {
  it('detects png, jpeg and webp', () => {
    expect(sniffImage(PNG)).toBe('image/png');
    expect(sniffImage(JPEG)).toBe('image/jpeg');
    expect(sniffImage(WEBP)).toBe('image/webp');
  });

  it('rejects gif, svg and empty buffers', () => {
    expect(sniffImage(GIF)).toBeNull();
    expect(sniffImage(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'))).toBeNull();
    expect(sniffImage(Buffer.alloc(0))).toBeNull();
  });
});

describe('authorization', () => {
  it('401 when there is no session', async () => {
    mockGetUser.mockResolvedValue({ data: { user: null } });
    const res = await POST(jsonRequest({ file: 'data:image/png;base64,iVBORw0KGgo=' }));
    expect(res.status).toBe(401);
    expect(mockUpload).not.toHaveBeenCalled();
  });

  it('403 for an authenticated tenant', async () => {
    asTenant();
    const res = await POST(jsonRequest({ file: 'data:image/png;base64,iVBORw0KGgo=' }));
    expect(res.status).toBe(403);
    expect(mockUpload).not.toHaveBeenCalled();
  });

  it('allows a platform admin by email even without an owner role', async () => {
    process.env.NEXT_PUBLIC_PLATFORM_ADMIN_EMAILS = 'admin@x.com';
    mockGetUser.mockResolvedValue({ data: { user: { id: 'a1', email: 'admin@x.com' } } });
    asTenant();
    const res = await POST(jsonRequest({ file: 'data:image/png;base64,iVBORw0KGgo=' }));
    expect(res.status).toBe(200);
  });

  it('allows an owner', async () => {
    const res = await POST(multipartRequest(new Blob([PNG], { type: 'image/png' })));
    expect(res.status).toBe(200);
  });
});

describe('size limit', () => {
  it('413 for a multipart file over 5MB', async () => {
    const big = new Blob([PNG, Buffer.alloc(5 * 1024 * 1024)], { type: 'image/png' });
    const res = await POST(multipartRequest(big));
    expect(res.status).toBe(413);
    expect(mockUpload).not.toHaveBeenCalled();
  });

  it('413 for an oversized data URI', async () => {
    const payload = Buffer.alloc(5 * 1024 * 1024 + 10).toString('base64');
    const res = await POST(jsonRequest({ file: `data:image/png;base64,${payload}` }));
    expect(res.status).toBe(413);
  });
});

describe('mime / type validation', () => {
  it('415 when the bytes are not an allowed image despite a lying content-type', async () => {
    const res = await POST(multipartRequest(new Blob([GIF], { type: 'image/png' })));
    expect(res.status).toBe(415);
    expect(mockUpload).not.toHaveBeenCalled();
  });

  it('415 for an svg data URI', async () => {
    const res = await POST(
      jsonRequest({ file: `data:image/svg+xml;base64,${Buffer.from('<svg/>').toString('base64')}` })
    );
    expect(res.status).toBe(415);
  });

  it('415 for a javascript: or http URL', async () => {
    expect((await POST(jsonRequest({ file: 'javascript:alert(1)' }))).status).toBe(415);
    expect((await POST(jsonRequest({ file: 'https://evil.example/x.png' }))).status).toBe(415);
  });
});

describe('folder and path validation', () => {
  it.each([
    '/runmypg/../etc',
    '/runmypg/logos/../../secret',
    '/other/uploads',
    'runmypg/logos',
    '/runmypg',
    '/runmypg/logos/',
    '/runmypg/%2e%2e/x',
  ])('rejects folder %s', async (folder) => {
    const res = await POST(multipartRequest(new Blob([PNG], { type: 'image/png' }), folder));
    expect(res.status).toBe(400);
    expect(mockUpload).not.toHaveBeenCalled();
  });

  it('accepts the two allowlisted folders', async () => {
    expect(
      (await POST(multipartRequest(new Blob([PNG], { type: 'image/png' }), '/runmypg/logos'))).status
    ).toBe(200);
    expect(
      (await POST(multipartRequest(new Blob([PNG], { type: 'image/png' }), '/runmypg/uploads'))).status
    ).toBe(200);
  });

  it('rejects folder supplied via JSON body', async () => {
    const res = await POST(jsonRequest({ file: 'data:image/png;base64,iVBORw0KGgo=', folder: '/x' }));
    expect(res.status).toBe(400);
  });
});

describe('filename manipulation', () => {
  it.each([
    '../../evil.png',
    '/etc/passwd',
    'a/b.png',
    'logo.png\u0000.txt',
    'logo<script>.png',
    'line\nbreak.png',
  ])('rejects filename %p', async (name) => {
    const res = await POST(multipartRequest(new Blob([PNG], { type: 'image/png' }), '/runmypg/logos', name));
    expect(res.status).toBe(400);
    expect(mockUpload).not.toHaveBeenCalled();
  });

  it('415 when an empty filename leaves no blob to validate', async () => {
    const res = await POST(multipartRequest(new Blob([PNG], { type: 'image/png' }), '/runmypg/logos', ''));
    expect(res.status).toBe(415);
    expect(mockUpload).not.toHaveBeenCalled();
  });

  it('accepts a normal filename', async () => {
    const res = await POST(multipartRequest(new Blob([PNG], { type: 'image/png' }), '/runmypg/logos', 'pg-logo_2.png'));
    expect(res.status).toBe(200);
    expect(mockUpload).toHaveBeenCalledWith(
      expect.objectContaining({ folder: '/runmypg/logos', fileName: 'pg-logo_2.png' })
    );
  });
});

describe('input presence', () => {
  it('400 when no file is supplied', async () => {
    const res = await POST(jsonRequest({}));
    expect(res.status).toBe(400);
  });

  it('400 on invalid JSON', async () => {
    const req = new Request('http://localhost/api/upload', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{not json',
    });
    expect((await POST(req)).status).toBe(400);
  });
});
