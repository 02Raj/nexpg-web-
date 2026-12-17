import {
  FEEDBACK_KINDS,
  feedbackKindLabel,
  fetchMyFeedback,
  markFeedbackRepliesSeen,
  submitUserFeedback,
  type FeedbackKind,
} from '@/api/feedback';
import { prettyDate } from '@/lib/format';
import { queryClient } from '@/lib/query';
import { feedbackOwnerStatus, isOpenFeedback, unseenReplies, type MyFeedback } from '@nexpg/shared/feedback';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { ErrorText } from '@/components/ErrorText';
import { Screen } from '@/components/Screen';
import { rpcMessage } from '@/lib/format';
import { useBuilding } from '@/providers/BuildingProvider';
import { colors, radius } from '@/theme/tokens';
import { fonts } from '@/theme/fonts';
import { type } from '@/theme/type';
import { useRouter } from 'expo-router';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

export default function FeedbackScreen() {
  const router = useRouter();
  const { building } = useBuilding();
  const [kind, setKind] = useState<FeedbackKind>('problem');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mine = useQuery({ queryKey: ['my-feedback'], queryFn: fetchMyFeedback });
  const history = mine.data ?? [];
  const unseen = unseenReplies(history);
  const freshIds = useRef(new Set<string>());
  for (const f of history) if (f.admin_reply && !f.reply_seen_at) freshIds.current.add(f.id);

  useEffect(() => {
    if (unseen > 0) {
      markFeedbackRepliesSeen()
        .then(() => queryClient.invalidateQueries({ queryKey: ['my-feedback'] }))
        .catch(() => undefined);
    }
  }, [unseen]);

  const selected = FEEDBACK_KINDS.find((k) => k.id === kind)!;
  const appSource = Platform.OS === 'ios' ? 'ios' : 'android';

  async function onSend() {
    setError(null);
    if (message.trim().length < 5) {
      setError('Write a few words so we understand.');
      return;
    }
    setBusy(true);
    try {
      await submitUserFeedback({
        kind,
        message,
        buildingId: building?.id,
        appSource,
      });
      setSent(true);
      setMessage('');
      queryClient.invalidateQueries({ queryKey: ['my-feedback'] });
    } catch (e) {
      setError(rpcMessage(e, 'Could not send. Try again later.'));
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <Screen scroll>
        <View style={styles.header}>
          <Text style={type.kicker}>Feedback</Text>
          <Text style={type.display}>Got it.</Text>
          <Text style={[type.bodyMuted, { marginTop: 10 }]}>
            Your note is with the RunMyPG team. Its status and our reply show below.
          </Text>
        </View>
        <Button label="Back to settings" variant="secondary" onPress={() => router.back()} />
        <Button label="Send another" variant="ghost" onPress={() => setSent(false)} style={{ marginTop: 10 }} />
        <FeedbackHistory list={history} fresh={freshIds.current} />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <View style={styles.header}>
        <Text style={type.kicker}>Help us improve</Text>
        <Text style={type.display}>Feedback</Text>
        <Text style={[type.bodyMuted, { marginTop: 10 }]}>
          Bug, stuck, feature idea, or “too hectic” — one tap, short note.
        </Text>
      </View>

      <Text style={type.section}>What is this about?</Text>
      <View style={styles.chips}>
        {FEEDBACK_KINDS.map((item) => {
          const on = kind === item.id;
          return (
            <Pressable
              key={item.id}
              onPress={() => setKind(item.id)}
              style={[styles.chip, on && styles.chipOn]}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
            >
              <Text style={[styles.chipText, on && styles.chipTextOn]}>{item.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={[type.small, { marginBottom: 12 }]}>{selected.hint}</Text>

      <Text style={type.section}>Your note</Text>
      <TextInput
        value={message}
        onChangeText={setMessage}
        multiline
        maxLength={2000}
        placeholder={
          kind === 'bug'
            ? 'What happened? Which screen?'
            : kind === 'feature'
              ? 'What would help your PG?'
              : kind === 'ux'
                ? 'What felt confusing?'
                : 'What were you trying to do?'
        }
        placeholderTextColor={colors.inkFaint}
        style={styles.input}
        textAlignVertical="top"
      />
      {building ? (
        <Text style={[type.small, { marginTop: 8 }]}>Linked to PG: {building.name}</Text>
      ) : null}

      <ErrorText message={error} />
      <Button
        label={busy ? 'Sending…' : 'Send feedback'}
        onPress={onSend}
        disabled={busy}
        style={{ marginTop: 16 }}
      />
      <Button label="Cancel" variant="ghost" onPress={() => router.back()} style={{ marginTop: 10 }} />
      <FeedbackHistory list={history} fresh={freshIds.current} />
    </Screen>
  );
}

function FeedbackHistory({ list, fresh }: { list: MyFeedback[]; fresh: Set<string> }) {
  if (list.length === 0) return null;
  return (
    <View style={{ marginTop: 28, marginBottom: 24 }}>
      <Text style={[type.section, { marginBottom: 10 }]}>Your feedback</Text>
      {list.map((f) => (
        <View key={f.id} style={styles.histItem}>
          <View style={styles.histTop}>
            <Text style={styles.histKind}>{feedbackKindLabel(f.kind)}</Text>
            <Text
              style={[
                styles.histStatus,
                isOpenFeedback(f.status) && styles.histOpen,
                f.status === 'resolved' && styles.histDone,
              ]}
            >
              {feedbackOwnerStatus(f.status)}
            </Text>
            <Text style={styles.histDate}>{prettyDate(f.created_at.slice(0, 10))}</Text>
          </View>
          <Text style={styles.histMessage}>{f.message}</Text>
          {f.admin_reply ? (
            <View style={styles.reply}>
              <Text style={styles.replyBy}>
                RunMyPG team{f.replied_at ? ` · ${prettyDate(f.replied_at.slice(0, 10))}` : ''}
                {fresh.has(f.id) ? '  • New' : ''}
              </Text>
              <Text style={styles.replyText}>{f.admin_reply}</Text>
            </View>
          ) : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  histItem: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 14,
    backgroundColor: colors.white,
    padding: 14,
    marginBottom: 10,
    gap: 8,
  },
  histTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  histKind: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.ink },
  histStatus: {
    fontFamily: fonts.bodySemi,
    fontSize: 11,
    color: colors.inkMuted,
    backgroundColor: colors.paper,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  histOpen: { color: colors.ochreDeep, backgroundColor: colors.ochreSoft },
  histDone: { color: colors.green },
  histDate: { marginLeft: 'auto', fontFamily: fonts.body, fontSize: 12, color: colors.inkFaint },
  histMessage: { fontFamily: fonts.body, fontSize: 14, color: colors.ink, lineHeight: 20 },
  reply: { borderLeftWidth: 3, borderLeftColor: colors.green, backgroundColor: colors.paper, padding: 10, borderRadius: 8 },
  replyBy: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.green },
  replyText: { fontFamily: fonts.body, fontSize: 14, color: colors.ink, marginTop: 4, lineHeight: 20 },
  header: {
    paddingTop: 8,
    marginBottom: 20,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
    marginBottom: 6,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.paper,
  },
  chipOn: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  chipText: {
    fontFamily: fonts.bodySemi,
    fontSize: 14,
    color: colors.ink,
  },
  chipTextOn: {
    color: colors.paper,
  },
  input: {
    marginTop: 8,
    minHeight: 120,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.sm,
    padding: 12,
    fontFamily: fonts.body,
    fontSize: 16,
    color: colors.ink,
    backgroundColor: colors.white,
  },
});
