import { addEnquiry, deleteEnquiry, fetchEnquiries, updateEnquiry } from '@/api/nexpg';
import { Button } from '@/components/Button';
import { ErrorText } from '@/components/ErrorText';
import { Field } from '@/components/Field';
import { Screen } from '@/components/Screen';
import { inr, rpcMessage, todayIST } from '@/lib/format';
import { keys, queryClient } from '@/lib/query';
import { useBuilding } from '@/providers/BuildingProvider';
import { colors, radius } from '@/theme/tokens';
import { fonts } from '@/theme/fonts';
import { type } from '@/theme/type';
import type { Enquiry, EnquirySource } from '@/types/database';
import {
  ENQUIRY_SOURCES,
  addDaysISO,
  enquiryCounts,
  enquiryDue,
  enquirySourceLabel,
  enquiryStatusLabel,
  enquiryWhatsAppUrl,
  isOpenEnquiry,
  quickDates,
} from '@nexpg/shared/frontdesk';
import { useMutation, useQuery } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

type Filter = 'open' | 'converted' | 'lost' | 'all';

export default function EnquiriesScreen() {
  const router = useRouter();
  const { building } = useBuilding();
  const buildingId = building?.id ?? '';
  const today = todayIST();
  const [filter, setFilter] = useState<Filter>('open');
  const [adding, setAdding] = useState(false);

  const q = useQuery({
    queryKey: keys.enquiries(buildingId),
    queryFn: () => fetchEnquiries(buildingId),
    enabled: Boolean(buildingId),
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: keys.enquiries(buildingId) });

  const update = useMutation({
    mutationFn: (v: { id: string; patch: Parameters<typeof updateEnquiry>[1] }) => updateEnquiry(v.id, v.patch),
    onSuccess: async () => {
      await Haptics.selectionAsync();
      await refresh();
    },
  });
  const remove = useMutation({ mutationFn: deleteEnquiry, onSuccess: refresh });

  const all = q.data ?? [];
  const counts = enquiryCounts(all);
  const rows = useMemo(() => {
    const list = all.filter((e) =>
      filter === 'all' ? true : filter === 'open' ? isOpenEnquiry(e) : e.status === filter,
    );
    if (filter !== 'open') return list;
    // Most urgent first: overdue, today, upcoming, then the rest by newest.
    const rank = (e: Enquiry) => {
      const due = enquiryDue(e, today);
      return due?.tone === 'overdue' ? 0 : due?.tone === 'today' ? 1 : due ? 2 : 3;
    };
    return [...list].sort((a, b) => rank(a) - rank(b));
  }, [all, filter, today]);

  if (!building) return null;

  const next = (e: Enquiry) => {
    const opts: { text: string; onPress: () => void; style?: 'destructive' | 'cancel' }[] = [];
    if (e.status !== 'visit_booked') {
      opts.push({ text: 'Book visit for tomorrow', onPress: () => update.mutate({ id: e.id, patch: { status: 'visit_booked', visit_on: addDaysISO(today, 1) } }) });
    }
    if (e.status === 'visit_booked' || e.status === 'new') {
      opts.push({ text: 'Mark visited', onPress: () => update.mutate({ id: e.id, patch: { status: 'visited', visit_on: e.visit_on ?? today } }) });
    }
    opts.push({ text: 'Call back tomorrow', onPress: () => update.mutate({ id: e.id, patch: { follow_up_on: addDaysISO(today, 1) } }) });
    opts.push({ text: 'Lost (not interested)', style: 'destructive', onPress: () => update.mutate({ id: e.id, patch: { status: 'lost', follow_up_on: null } }) });
    opts.push({ text: 'Cancel', style: 'cancel', onPress: () => undefined });
    Alert.alert(e.full_name, 'What happened?', opts);
  };

  const convert = (e: Enquiry) =>
    router.push({
      pathname: '/(app)/tenant/new',
      params: { name: e.full_name, phone: e.phone, rent: e.budget ? String(Math.round(e.budget)) : '', enquiryId: e.id },
    });

  return (
    <Screen scroll>
      <Pressable onPress={() => router.back()} hitSlop={10}>
        <Text style={styles.back}>Back</Text>
      </Pressable>
      <Text style={type.kicker}>Enquiries</Text>
      <Text style={[type.display, { marginBottom: 6 }]}>Every lead.</Text>
      <Text style={[type.bodyMuted, { marginBottom: 14 }]}>
        Note each call and walk-in. Book the visit, call back on time, and turn them into tenants in one tap.
      </Text>

      <View style={styles.summary}>
        <View style={styles.sumCell}>
          <Text style={styles.sumLabel}>Open</Text>
          <Text style={styles.sumValue}>{counts.open}</Text>
        </View>
        <View style={styles.sumCell}>
          <Text style={styles.sumLabel}>Joined</Text>
          <Text style={[styles.sumValue, { color: colors.green }]}>{counts.converted}</Text>
        </View>
        <View style={styles.sumCell}>
          <Text style={styles.sumLabel}>Conversion</Text>
          <Text style={styles.sumValue}>{counts.conversion === null ? '—' : `${counts.conversion}%`}</Text>
        </View>
      </View>

      <Button label="+ Add enquiry" onPress={() => setAdding(true)} style={{ marginTop: 14 }} />

      <View style={styles.tabs}>
        {(
          [
            ['open', `Open ${counts.open}`],
            ['converted', `Joined ${counts.converted}`],
            ['lost', `Lost ${counts.lost}`],
            ['all', 'All'],
          ] as [Filter, string][]
        ).map(([v, label]) => (
          <Pressable key={v} onPress={() => setFilter(v)} style={[styles.chip, filter === v && styles.chipOn]}>
            <Text style={[styles.chipText, filter === v && styles.chipTextOn]}>{label}</Text>
          </Pressable>
        ))}
      </View>

      <ErrorText message={q.error || update.error || remove.error ? rpcMessage(q.error || update.error || remove.error) : null} />

      {q.isLoading ? (
        <Text style={type.bodyMuted}>Loading…</Text>
      ) : rows.length === 0 ? (
        <Text style={type.bodyMuted}>
          {filter === 'open' ? 'No open enquiries. Tap “Add enquiry” when someone calls or walks in.' : 'Nothing here yet.'}
        </Text>
      ) : (
        rows.map((e) => {
          const due = enquiryDue(e, today);
          const open = isOpenEnquiry(e);
          return (
            <View key={e.id} style={styles.card}>
              <View style={styles.cardHead}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{e.full_name}</Text>
                  <Text style={styles.meta}>
                    {enquirySourceLabel(e.source)}
                    {e.budget ? ` · ${inr(e.budget)}/mo` : ''}
                    {e.sharing ? ` · ${e.sharing}-sharing` : ''}
                  </Text>
                </View>
                <Text style={[styles.status, e.status === 'converted' && { color: colors.green }, e.status === 'lost' && { color: colors.inkFaint }]}>
                  {enquiryStatusLabel(e.status)}
                </Text>
              </View>
              {due ? (
                <Text style={[styles.due, due.tone === 'overdue' && { color: colors.red }, due.tone === 'today' && { color: colors.ochreDeep }]}>
                  {due.text}
                </Text>
              ) : null}
              {e.note ? <Text style={styles.note}>{e.note}</Text> : null}
              <View style={styles.actions}>
                <Pressable style={styles.action} onPress={() => Linking.openURL(`tel:${e.phone}`)}>
                  <Text style={styles.actionText}>Call</Text>
                </Pressable>
                <Pressable style={styles.action} onPress={() => Linking.openURL(enquiryWhatsAppUrl(e, building.name))}>
                  <Text style={styles.actionText}>WhatsApp</Text>
                </Pressable>
                {open ? (
                  <>
                    <Pressable style={styles.action} onPress={() => next(e)}>
                      <Text style={styles.actionText}>Update ▾</Text>
                    </Pressable>
                    <Pressable style={[styles.action, styles.actionPrimary]} onPress={() => convert(e)}>
                      <Text style={[styles.actionText, { color: colors.paper }]}>Joined → add</Text>
                    </Pressable>
                  </>
                ) : e.status === 'converted' && e.converted_tenant_id ? (
                  <Pressable style={styles.action} onPress={() => router.push(`/(app)/tenant/${e.converted_tenant_id}`)}>
                    <Text style={styles.actionText}>Open tenant</Text>
                  </Pressable>
                ) : (
                  <>
                    <Pressable style={styles.action} onPress={() => update.mutate({ id: e.id, patch: { status: 'new' } })}>
                      <Text style={styles.actionText}>Reopen</Text>
                    </Pressable>
                    <Pressable
                      style={styles.action}
                      onPress={() =>
                        Alert.alert('Delete enquiry?', e.full_name, [
                          { text: 'Cancel', style: 'cancel' },
                          { text: 'Delete', style: 'destructive', onPress: () => remove.mutate(e.id) },
                        ])
                      }
                    >
                      <Text style={[styles.actionText, { color: colors.red }]}>Delete</Text>
                    </Pressable>
                  </>
                )}
              </View>
            </View>
          );
        })
      )}
      <View style={{ height: 32 }} />

      <AddEnquiryModal visible={adding} onClose={() => setAdding(false)} buildingId={buildingId} today={today} onSaved={refresh} />
    </Screen>
  );
}

function AddEnquiryModal({
  visible,
  onClose,
  buildingId,
  today,
  onSaved,
}: {
  visible: boolean;
  onClose: () => void;
  buildingId: string;
  today: string;
  onSaved: () => Promise<unknown>;
}) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [source, setSource] = useState<EnquirySource>('call');
  const [budget, setBudget] = useState('');
  const [visitOn, setVisitOn] = useState<string | null>(null);
  const [followUpOn, setFollowUpOn] = useState<string | null>(null);
  const [note, setNote] = useState('');

  const save = useMutation({
    mutationFn: () =>
      addEnquiry(buildingId, {
        fullName: name,
        phone,
        source,
        budget: Number(budget) || null,
        visitOn,
        followUpOn: visitOn ? null : followUpOn,
        note,
      }),
    onSuccess: async () => {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setName('');
      setPhone('');
      setBudget('');
      setVisitOn(null);
      setFollowUpOn(null);
      setNote('');
      await onSaved();
      onClose();
    },
  });

  const valid = name.trim().length >= 1 && /^[6-9]\d{9}$/.test(phone);
  const dates = quickDates(today);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <ScrollView keyboardShouldPersistTaps="handled">
            <Text style={[type.section, { marginBottom: 12 }]}>New enquiry</Text>
            <View style={{ gap: 10 }}>
              <Field label="Name" value={name} onChangeText={setName} placeholder="Who called?" maxLength={80} />
              <Field
                label="Phone"
                keyboardType="phone-pad"
                value={phone}
                onChangeText={(v) => setPhone(v.replace(/\D/g, '').slice(-10))}
                placeholder="98XXXXXXXX"
                maxLength={10}
              />
            </View>

            <Text style={styles.label}>How did they find you?</Text>
            <View style={styles.chipRow}>
              {ENQUIRY_SOURCES.map((s) => (
                <Pressable key={s.value} onPress={() => setSource(s.value)} style={[styles.chip, source === s.value && styles.chipOn]}>
                  <Text style={[styles.chipText, source === s.value && styles.chipTextOn]}>{s.label}</Text>
                </Pressable>
              ))}
            </View>

            <Field
              label="Budget per month (₹, optional)"
              keyboardType="number-pad"
              value={budget}
              onChangeText={(v) => setBudget(v.replace(/\D/g, ''))}
              placeholder="e.g. 7000"
            />

            <Text style={styles.label}>Visit</Text>
            <View style={styles.chipRow}>
              <Pressable onPress={() => setVisitOn(null)} style={[styles.chip, visitOn === null && styles.chipOn]}>
                <Text style={[styles.chipText, visitOn === null && styles.chipTextOn]}>Not yet</Text>
              </Pressable>
              {dates.map((d) => (
                <Pressable key={d.label} onPress={() => setVisitOn(d.value)} style={[styles.chip, visitOn === d.value && styles.chipOn]}>
                  <Text style={[styles.chipText, visitOn === d.value && styles.chipTextOn]}>{d.label}</Text>
                </Pressable>
              ))}
            </View>

            {visitOn === null ? (
              <>
                <Text style={styles.label}>Call back</Text>
                <View style={styles.chipRow}>
                  <Pressable onPress={() => setFollowUpOn(null)} style={[styles.chip, followUpOn === null && styles.chipOn]}>
                    <Text style={[styles.chipText, followUpOn === null && styles.chipTextOn]}>No reminder</Text>
                  </Pressable>
                  {dates.slice(1).map((d) => (
                    <Pressable key={d.label} onPress={() => setFollowUpOn(d.value)} style={[styles.chip, followUpOn === d.value && styles.chipOn]}>
                      <Text style={[styles.chipText, followUpOn === d.value && styles.chipTextOn]}>{d.label}</Text>
                    </Pressable>
                  ))}
                </View>
              </>
            ) : null}

            <Field label="Note (optional)" value={note} onChangeText={setNote} placeholder="Wants AC room, student, joins in Jan…" maxLength={300} />

            <ErrorText message={save.error ? rpcMessage(save.error) : null} />
            <View style={{ gap: 8, marginTop: 12 }}>
              <Button label={save.isPending ? 'Saving…' : 'Save enquiry'} disabled={!valid || save.isPending} onPress={() => save.mutate()} />
              <Button label="Cancel" variant="ghost" onPress={onClose} />
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  back: { fontFamily: fonts.bodyMedium, color: colors.ochreDeep, paddingVertical: 12 },
  summary: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 18,
    backgroundColor: colors.white,
    paddingVertical: 14,
  },
  sumCell: { flex: 1, alignItems: 'center', gap: 4 },
  sumLabel: { fontFamily: fonts.bodyMedium, fontSize: 11, color: colors.inkMuted, textTransform: 'uppercase', letterSpacing: 0.8 },
  sumValue: { fontFamily: fonts.monoBold, fontSize: 20, color: colors.ink },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 16 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  chipOn: { backgroundColor: colors.ink, borderColor: colors.ink },
  chipText: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.ink },
  chipTextOn: { color: colors.paper },
  card: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 16,
    backgroundColor: colors.white,
    padding: 14,
    marginBottom: 10,
    gap: 6,
  },
  cardHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  name: { fontFamily: fonts.bodySemi, fontSize: 16, color: colors.ink },
  meta: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted, marginTop: 2 },
  status: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.ochreDeep },
  due: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.inkMuted },
  note: { fontFamily: fonts.body, fontSize: 13, color: colors.ink },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  action: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.paper,
  },
  actionPrimary: { backgroundColor: colors.ochreDeep, borderColor: colors.ochreDeep },
  actionText: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.ink },
  label: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.inkMuted, marginTop: 14, marginBottom: 8 },
  backdrop: { flex: 1, backgroundColor: 'rgba(22,48,43,0.4)', justifyContent: 'flex-end' },
  sheet: {
    maxHeight: '90%',
    backgroundColor: colors.paper,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 20,
  },
});
