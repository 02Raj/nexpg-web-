import { uploadToImageKit } from '@/lib/imagekit';
import { isPlatformAdminEmail } from '@/lib/platform-admin';
import { createClient } from '@/lib/supabase/server';
import {
  ALLOWED_UPLOAD_FOLDER as ALLOWED_FOLDER,
  MAX_UPLOAD_BYTES as MAX_BYTES,
  SAFE_UPLOAD_NAME as SAFE_NAME,
  dataUriBytes,
  sniffImage,
  validateDataUri,
} from '@/lib/upload-validation';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

// Owners own the buildings a logo belongs to; tenants must not write media.
async function isOwnerOrAdmin(userId: string, email: string | null | undefined) {
  if (isPlatformAdminEmail(email)) return true;
  const { data } = await roleClient()
    .from('user_profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle();
  return (data as { role?: string } | null)?.role === 'owner';
}

function roleClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error('Supabase is not configured');
  return createSupabaseClient(url, key, { auth: { persistSession: false } });
}

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (!(await isOwnerOrAdmin(user.id, user.email))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  let file: string | null = null;
  let fileName: string = `upload_${Date.now()}`;
  let folder: string = '/runmypg/uploads';

  const contentType = req.headers.get('content-type') || '';

  if (contentType.includes('multipart/form-data')) {
    const formData = await req.formData();
    const uploadedFile = formData.get('file');
    const folderField = formData.get('folder');
    if (folderField && typeof folderField === 'string') {
      folder = folderField;
    }

    if (uploadedFile instanceof Blob) {
      if (uploadedFile.size > MAX_BYTES) {
        return NextResponse.json({ error: 'File must be under 5MB' }, { status: 413 });
      }
      const buffer = Buffer.from(await uploadedFile.arrayBuffer());
      const mime = sniffImage(buffer);
      if (!mime) {
        return NextResponse.json({ error: 'Only PNG, JPEG or WebP images are allowed' }, { status: 415 });
      }
      file = `data:${mime};base64,${buffer.toString('base64')}`;
      if ('name' in uploadedFile && typeof uploadedFile.name === 'string') {
        fileName = uploadedFile.name;
      }
    } else if (typeof uploadedFile === 'string') {
      file = validateDataUri(uploadedFile);
      if (!file) {
        return NextResponse.json({ error: 'Only PNG, JPEG or WebP images are allowed' }, { status: 415 });
      }
      if (dataUriBytes(file) > MAX_BYTES) {
        return NextResponse.json({ error: 'File must be under 5MB' }, { status: 413 });
      }
    }
  } else {
    let body: { file?: unknown; fileName?: unknown; folder?: unknown };
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
    }
    if (typeof body.file !== 'string') {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }
    file = validateDataUri(body.file);
    if (!file) {
      return NextResponse.json({ error: 'Only PNG, JPEG or WebP images are allowed' }, { status: 415 });
    }
    if (dataUriBytes(file) > MAX_BYTES) {
      return NextResponse.json({ error: 'File must be under 5MB' }, { status: 413 });
    }
    if (typeof body.fileName === 'string' && body.fileName) fileName = body.fileName;
    if (typeof body.folder === 'string' && body.folder) folder = body.folder;
  }

  if (!file) {
    return NextResponse.json({ error: 'No file provided' }, { status: 400 });
  }

  if (!ALLOWED_FOLDER.test(folder)) {
    return NextResponse.json({ error: 'Invalid upload folder' }, { status: 400 });
  }

  if (!SAFE_NAME.test(fileName)) {
    return NextResponse.json({ error: 'Invalid file name' }, { status: 400 });
  }

  try {
    const result = await uploadToImageKit({
      file,
      fileName,
      folder,
    });

    return NextResponse.json(result);
  } catch (err: unknown) {
    console.error('[api/upload] ImageKit upload failed:', err);
    const notConfigured = err instanceof Error && err.message.includes('not configured');
    return NextResponse.json(
      { error: notConfigured ? 'Image service unavailable' : 'Upload failed' },
      { status: 503 }
    );
  }
}
