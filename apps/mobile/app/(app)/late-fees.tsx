import { applyLateFees, updateLateFeeRules } from '@/api/nexpg';
import { Button } from '@/components/Button';
import { ErrorText } from '@/components/ErrorText';
import { Field } from '@/components/Field';
import { Screen } from '@/components/Screen';
import { rpcMessage } from '@/lib/format';
import { keys, queryClient } from '@/lib/query';
import { useBuilding } from '@/providers/BuildingProvider';
import { colors, radius } from '@/theme/tokens';
import { fonts } from '@/theme/fonts';
import { type } from '@/theme/type';
import {
  describeLateFee,
  lateFeeExample,
  lateFeeRulesOf,
  validateLateFeeRules,
  type LateFeeRules,
} from '@nexpg/shared/operations';
import { useMutation } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

export default function LateFeesScreen() {
  const router = useRouter();
  const { building } = useBuilding();
  const saved = lateFeeRulesOf(building);
  const [enabled, setEnabled] = useState(saved.enabled);
  const [feeType, setFeeType] = useState<LateFeeRules['type']>(saved.type);
  const [amount, setAmount] = useState(saved.amount ? String(saved.amount) : '');
  const [grace, setGrace] = useState(String(saved.graceDays));
  const [cap, setCap] = useState(saved.cap == null ? '' : String(saved.cap));
  const [msg, setMsg] = useState<string | null>(null);
  const [tried, setTried] = useState(false);

  const rules: LateFeeRules = {
    enabled,
    type: feeType,
    amount: Number(amount) || 0,
    graceDays: grace === '' ? NaN : Number(grace),
    cap: feeType === 'per_day' && cap !== '' ? Number(cap) : null,
  };
  const error = validateLateFeeRules(rules);

  const save = useMutation({
    mutationFn: async () => {
      await updateLateFeeRules(building!.id, rules);
      return enabled ? applyLateFees(building!.id).catch(() => 0) : 0;
    },
    onSuccess: async (applied) => {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setTried(false);
      setMsg(
        enabled
          ? applied > 0
            ? `Saved. Late fee added to ${applied} overdue bill${applied === 1 ? '' : 's'}.`
            : 'Saved. It applies automatically to bills that become overdue.'
          : 'Late fees turned off.',
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: keys.buildings }),
        queryClient.invalidateQueries({ queryKey: ['invoices', building!.id] }),
        queryClient.invalidateQueries({ queryKey: keys.dashboard(building!.id) }),
      ]);
    },
  });

  if (!building) return null;
  const example = lateFeeExample(rules, building.billing_date);

  return (
    <Screen scroll>
      <Pressable onPress={() => router.back()} hitSlop={10}>
        <Text style={styles.back}>Back</Text>
      </Pressable>
      <Text style={type.kicker}>Late fee</Text>
      <Text style={[type.title, { marginTop: 4 }]}>Charge late payers automatically.</Text>
      <Text style={[type.bodyMuted, { marginTop: 6 }]}>
        Rent day is the {building.billing_date}. The fee is added to unpaid bills by itself, and you can waive it on any bill.
      </Text>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Automatic late fee</Text>
        <Switch
          value={enabled}
          onValueChange={setEnabled}
          trackColor={{ true: colors.green, false: colors.paperDeep }}
          thumbColor={colors.white}
          accessibilityLabel="Charge late fee automatically"
        />
      </View>

      {enabled ? (
        <View style={{ gap: 12 }}>
          <View style={styles.segment}>
            {(['flat', 'per_day'] as const).map((t) => (
              <Pressable
                key={t}
                onPress={() => setFeeType(t)}
                style={[styles.seg, feeType === t && styles.segOn]}
                accessibilityRole="radio"
                accessibilityState={{ checked: feeType === t }}
              >
                <Text style={[styles.segText, feeType === t && styles.segTextOn]}>{t === 'flat' ? 'One-time fee' : 'Per day'}</Text>
              </Pressable>
            ))}
          </View>
          <Field
            label={feeType === 'flat' ? 'Late fee (₹)' : 'Fee per day (₹)'}
            keyboardType="decimal-pad"
            value={amount}
            onChangeText={(v) => setAmount(v.replace(/[^\d.]/g, ''))}
            placeholder={feeType === 'flat' ? '200' : '50'}
          />
          <Field
            label="Grace days after rent day"
            keyboardType="number-pad"
            value={grace}
            onChangeText={(v) => setGrace(v.replace(/\D/g, '').slice(0, 2))}
            placeholder="5"
          />
          {feeType === 'per_day' ? (
            <Field
              label="Maximum (₹, optional)"
              keyboardType="decimal-pad"
              value={cap}
              onChangeText={(v) => setCap(v.replace(/[^\d.]/g, ''))}
              placeholder="1000"
            />
          ) : null}
          {!error ? (
            <View style={styles.preview}>
              <Text style={styles.previewStrong}>{describeLateFee(rules, building.billing_date)}.</Text>
              {example ? <Text style={styles.previewText}>Example: {example}</Text> : null}
              <Text style={styles.previewText}>Starts with bills that become overdue after you save.</Text>
            </View>
          ) : null}
        </View>
      ) : (
        <Text style={type.bodyMuted}>Off. Turn it on to stop chasing late payers manually.</Text>
      )}

      <Button
        label={save.isPending ? 'Saving…' : 'Save late fee rule'}
        disabled={save.isPending}
        onPress={() => {
          setTried(true);
          if (!error) save.mutate();
        }}
        style={{ marginTop: 18 }}
      />
      <View style={{ height: 10 }} />
      <ErrorText message={tried && error ? error : save.error ? rpcMessage(save.error) : msg} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: { fontFamily: fonts.bodyMedium, color: colors.ochreDeep, paddingVertical: 12 },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    marginVertical: 18,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  toggleLabel: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.ink },
  segment: {
    flexDirection: 'row',
    gap: 4,
    padding: 4,
    borderRadius: radius.md,
    backgroundColor: colors.paperDeep,
  },
  seg: { flex: 1, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  segOn: { backgroundColor: colors.white },
  segText: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.inkMuted },
  segTextOn: { color: colors.ink },
  preview: {
    gap: 4,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(22,48,43,0.2)',
    backgroundColor: colors.paper,
  },
  previewStrong: { fontFamily: fonts.bodySemi, fontSize: 14, color: colors.ink },
  previewText: { fontFamily: fonts.body, fontSize: 12.5, lineHeight: 18, color: colors.inkMuted },
});
