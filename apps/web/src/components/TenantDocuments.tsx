'use client';

import {
  deleteTenantDocument,
  fetchTenantDocuments,
  setTenantDoc,
  tenantDocumentUrl,
  uploadTenantDocument,
} from '@/api/nexpg';
import { prettyDate, rpcMessage } from '@/lib/format';
import { keys, queryClient } from '@/lib/query';
import { toast } from '@/lib/toast';
import type { DocKind, Tenant, TenantDocument } from '@/types/database';
import { DOC_MIME_TYPES, MAX_DOC_BYTES, docsChecklist } from '@nexpg/shared/frontdesk';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Check, FileText, Image as ImageIcon, Lock, Paperclip, X } from 'lucide-react';
import { useRef, useState } from 'react';
import styles from './tenant-documents.module.css';

/** KYC checklist with private file upload. Owner and caretaker can both use it. */
export function TenantDocuments({ tenant }: { tenant: Tenant }) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [pendingKind, setPendingKind] = useState<DocKind | null>(null);

  const docs = useQuery({
    queryKey: keys.tenantDocs(tenant.id),
    queryFn: () => fetchTenantDocuments(tenant.id),
  });

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: keys.tenantDocs(tenant.id) }),
      queryClient.invalidateQueries({ queryKey: keys.tenant(tenant.id) }),
    ]);

  const tick = useMutation({
    mutationFn: (v: { kind: DocKind; done: boolean }) => setTenantDoc(tenant.id, v.kind, v.done),
    onSuccess: refresh,
    onError: (err) => toast.error(rpcMessage(err, 'Could not update checklist')),
  });

  const upload = useMutation({
    mutationFn: (v: { kind: DocKind; file: File }) =>
      uploadTenantDocument({
        buildingId: tenant.building_id,
        tenantId: tenant.id,
        kind: v.kind,
        body: v.file,
        mime: v.file.type,
        size: v.file.size,
        fileName: v.file.name,
      }),
    onSuccess: async () => {
      toast.success('Document saved privately.');
      await refresh();
    },
    onError: (err) => toast.error(rpcMessage(err, 'Could not upload document')),
    onSettled: () => setPendingKind(null),
  });

  const remove = useMutation({
    mutationFn: (d: TenantDocument) => deleteTenantDocument(d),
    onSuccess: async () => {
      toast.success('File deleted.');
      await refresh();
    },
    onError: (err) => toast.error(rpcMessage(err, 'Could not delete file')),
  });

  const pick = (kind: DocKind) => {
    setPendingKind(kind);
    fileInput.current?.click();
  };

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !pendingKind) return;
    if (!(DOC_MIME_TYPES as readonly string[]).includes(file.type)) {
      toast.error('Attach a photo (JPG, PNG, WebP) or a PDF.');
      setPendingKind(null);
      return;
    }
    if (file.size > MAX_DOC_BYTES) {
      toast.error('File must be under 5 MB.');
      setPendingKind(null);
      return;
    }
    upload.mutate({ kind: pendingKind, file });
  };

  const open = async (d: TenantDocument) => {
    // Open the tab first so pop-up blockers allow it, then point it at the short-lived link.
    const win = window.open('', '_blank');
    try {
      const url = await tenantDocumentUrl(d.storage_path);
      if (win) win.location.href = url;
      else window.location.href = url;
    } catch (err) {
      win?.close();
      toast.error(rpcMessage(err, 'Could not open file'));
    }
  };

  const list = docs.data ?? [];
  const checklist = docsChecklist(tenant.docs_done, list.map((d) => d.kind));

  return (
    <section className={styles.box} aria-label="Tenant documents">
      <div className={styles.head}>
        <h2 className="section">Documents</h2>
        <span className={checklist.complete ? styles.countDone : styles.count}>
          {checklist.done}/{checklist.total} done
        </span>
      </div>
      <p className={styles.privacy}>
        <Lock size={12} /> Files are private. Only you and your caretakers can open them, through a link that expires in 5 minutes.
      </p>

      <input ref={fileInput} type="file" accept={DOC_MIME_TYPES.join(',')} hidden onChange={onFile} />

      <ul className={styles.list}>
        {checklist.items.map((item) => {
          const files = list.filter((d) => d.kind === item.value);
          const busy = upload.isPending && pendingKind === item.value;
          return (
            <li key={item.value} className={styles.item}>
              <div className={styles.itemHead}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={item.done}
                  aria-label={item.label}
                  title={item.hasFile && !item.ticked ? 'Done — a file is attached' : item.ticked ? 'Untick' : 'Mark done without a file'}
                  className={item.done ? styles.checkOn : styles.check}
                  disabled={tick.isPending || (item.hasFile && !item.ticked)}
                  onClick={() => tick.mutate({ kind: item.value, done: !item.ticked })}
                >
                  {item.done ? <Check size={14} /> : null}
                </button>
                <div className={styles.itemText}>
                  <strong>{item.label}</strong>
                  <span>{item.hint}</span>
                </div>
                <button type="button" className={styles.attach} disabled={upload.isPending} onClick={() => pick(item.value)}>
                  <Paperclip size={13} /> {busy ? 'Uploading…' : files.length ? 'Add' : 'Attach'}
                </button>
              </div>
              {files.length > 0 ? (
                <div className={styles.files}>
                  {files.map((f) => (
                    <span key={f.id} className={styles.file}>
                      <button type="button" className={styles.fileOpen} onClick={() => open(f)}>
                        {f.mime_type === 'application/pdf' ? <FileText size={13} /> : <ImageIcon size={13} />}
                        {f.file_name || 'File'} · {prettyDate(f.created_at.slice(0, 10))}
                      </button>
                      <button
                        type="button"
                        className={styles.fileDelete}
                        aria-label={`Delete ${f.file_name || 'file'}`}
                        disabled={remove.isPending}
                        onClick={() => {
                          if (window.confirm(`Delete this ${item.label.toLowerCase()} file?`)) remove.mutate(f);
                        }}
                      >
                        <X size={13} />
                      </button>
                    </span>
                  ))}
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
