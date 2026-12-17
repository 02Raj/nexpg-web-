import {
  deleteTenantDocument,
  fetchTenantDocuments,
  setTenantDoc,
  tenantDocumentUrl,
  uploadTenantDocument,
} from '@/api/nexpg';
import { ErrorText } from '@/components/ErrorText';
import { prettyDate, rpcMessage } from '@/lib/format';
import { keys, queryClient } from '@/lib/query';
import { colors, radius } from '@/theme/tokens';
import { fonts } from '@/theme/fonts';
import { type } from '@/theme/type';
import type { DocKind, Tenant } from '@/types/database';
import { MAX_DOC_BYTES, docsChecklist } from '@nexpg/shared/frontdesk';
import { useMutation, useQuery } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function base64ToBytes(b64: string): Uint8Array {
  const clean = b64.replace(/[^A-Za-z0-9+/]/g, '');
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let o = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const n =
      (B64.indexOf(clean[i]) << 18) |
      (B64.indexOf(clean[i + 1]) << 12) |
      ((B64.indexOf(clean[i + 2]) & 63) << 6) |
      (B64.indexOf(clean[i + 3]) & 63);
    out[o++] = (n >> 16) & 255;
    if (i + 2 < clean.length) out[o++] = (n >> 8) & 255;
    if (i + 3 < clean.length) out[o++] = n & 255;
  }
  return out.slice(0, o);
}

/** KYC checklist with photo upload. Owner and caretaker can both use it. */
export function TenantDocuments({ tenant }: { tenant: Tenant }) {
  const [busyKind, setBusyKind] = useState<DocKind | null>(null);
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
    onSuccess: async () => {
      await Haptics.selectionAsync();
      await refresh();
    },
  });

  const upload = useMutation({
    mutationFn: async (v: { kind: DocKind; source: 'camera' | 'library' }) => {
      const perm =
        v.source === 'camera'
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) throw new Error('Allow camera/photos access in phone settings to attach documents.');
      const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.6, base64: true, exif: false };
      const res =
        v.source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
      if (res.canceled || !res.assets?.[0]?.base64) return false;
      const asset = res.assets[0];
      const bytes = base64ToBytes(asset.base64!);
      if (bytes.byteLength > MAX_DOC_BYTES) throw new Error('Photo is over 5 MB. Try again with a smaller photo.');
      const mime = asset.mimeType && asset.mimeType.startsWith('image/') ? asset.mimeType : 'image/jpeg';
      setBusyKind(v.kind);
      await uploadTenantDocument({
        buildingId: tenant.building_id,
        tenantId: tenant.id,
        kind: v.kind,
        body: bytes.buffer as ArrayBuffer,
        mime,
        size: bytes.byteLength,
        fileName: asset.fileName ?? `${v.kind}.jpg`,
      });
      return true;
    },
    onSuccess: async (saved) => {
      if (saved) await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await refresh();
    },
    onSettled: () => setBusyKind(null),
  });

  const remove = useMutation({ mutationFn: deleteTenantDocument, onSuccess: refresh });

  const open = async (path: string) => {
    try {
      await Linking.openURL(await tenantDocumentUrl(path));
    } catch (err) {
      Alert.alert('Could not open file', rpcMessage(err));
    }
  };

  const list = docs.data ?? [];
  const checklist = docsChecklist(tenant.docs_done, list.map((d) => d.kind));

  const attach = (kind: DocKind) =>
    Alert.alert('Attach a photo', 'Photograph the original or pick from gallery.', [
      { text: 'Camera', onPress: () => upload.mutate({ kind, source: 'camera' }) },
      { text: 'Gallery', onPress: () => upload.mutate({ kind, source: 'library' }) },
      { text: 'Cancel', style: 'cancel' },
    ]);

  return (
    <View style={styles.box}>
      <View style={styles.head}>
        <Text style={type.section}>Documents</Text>
        <Text style={[styles.count, checklist.complete && { color: colors.green }]}>
          {checklist.done}/{checklist.total} done
        </Text>
      </View>
      <Text style={type.small}>Files are private — only you and your caretaker can open them.</Text>

      {checklist.items.map((item) => {
        const files = list.filter((d) => d.kind === item.value);
        return (
          <View key={item.value} style={styles.item}>
            <View style={styles.itemHead}>
              <Pressable
                onPress={() => tick.mutate({ kind: item.value, done: !item.ticked })}
                disabled={tick.isPending || (item.hasFile && !item.ticked)}
                style={[styles.check, item.done && styles.checkOn]}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: item.done }}
                accessibilityLabel={item.label}
              >
                {item.done ? <Text style={styles.checkMark}>✓</Text> : null}
              </Pressable>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemLabel}>{item.label}</Text>
                <Text style={styles.itemHint}>{item.hint}</Text>
              </View>
              {busyKind === item.value ? (
                <ActivityIndicator color={colors.ochreDeep} />
              ) : (
                <Pressable onPress={() => attach(item.value)} disabled={upload.isPending} hitSlop={8}>
                  <Text style={styles.attach}>{files.length ? '+ Add' : '📎 Attach'}</Text>
                </Pressable>
              )}
            </View>
            {files.map((f) => (
              <View key={f.id} style={styles.file}>
                <Pressable onPress={() => open(f.storage_path)} style={{ flex: 1 }}>
                  <Text style={styles.fileName} numberOfLines={1}>
                    View {f.mime_type === 'application/pdf' ? 'PDF' : 'photo'} · {prettyDate(f.created_at.slice(0, 10))}
                  </Text>
                </Pressable>
                <Pressable
                  hitSlop={8}
                  onPress={() =>
                    Alert.alert('Delete this file?', item.label, [
                      { text: 'Cancel', style: 'cancel' },
                      { text: 'Delete', style: 'destructive', onPress: () => remove.mutate(f) },
                    ])
                  }
                >
                  <Text style={styles.fileDelete}>✕</Text>
                </Pressable>
              </View>
            ))}
          </View>
        );
      })}
      <ErrorText
        message={
          upload.error || tick.error || remove.error ? rpcMessage(upload.error || tick.error || remove.error) : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    marginTop: 16,
    padding: 16,
    gap: 6,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  count: { fontFamily: fonts.monoBold, fontSize: 13, color: colors.ochreDeep },
  item: { paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.line, gap: 6 },
  itemHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  check: {
    width: 26,
    height: 26,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkOn: { backgroundColor: colors.green, borderColor: colors.green },
  checkMark: { color: colors.paper, fontFamily: fonts.bodySemi, fontSize: 14 },
  itemLabel: { fontFamily: fonts.bodySemi, fontSize: 14, color: colors.ink },
  itemHint: { fontFamily: fonts.body, fontSize: 11.5, color: colors.inkMuted },
  attach: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.ochreDeep },
  file: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginLeft: 38,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: radius.sm,
    backgroundColor: colors.paper,
  },
  fileName: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.ink },
  fileDelete: { fontSize: 14, color: colors.inkFaint },
});
