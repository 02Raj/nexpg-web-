import { settleSecurityDeposit } from '@/api/nexpg';
import { Button } from '@/components/Button';
import { ErrorText } from '@/components/ErrorText';
import { inrExact, rpcMessage } from '@/lib/format';
import { colors, radius } from '@/theme/tokens';
import { fonts } from '@/theme/fonts';
import { type } from '@/theme/type';
import type { PaymentMode, SecurityDeposit } from '@/types/database';
import { DEPOSIT_DEDUCTION_REASONS, reviewDepositDeductions, settlementText, settlementTotals, whatsAppUrl } from '@nexpg/shared/money-docs';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Alert, Linking, Modal, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';

const MODES: { value: PaymentMode; label: string }[] = [
  { value: 'upi', label: 'UPI' },
  { value: 'cash', label: 'Cash' },
  { value: 'bank', label: 'Bank' },
];

type Row = { label: string; amount: string };

/** Settle a refund-due deposit with deductions, then send the settlement slip. Same rules as the web console. */
export function SettleDepositSheet({
  deposit,
  tenantName,
  tenantPhone,
  bedLabel,
  buildingName,
  onClose,
  onDone,
}: {
  deposit: SecurityDeposit;
  tenantName: string;
  tenantPhone: string;
  bedLabel?: string;
  buildingName: string;
  onClose: () => void;
  onDone: () => void | Promise<unknown>;
}) {
  const [rows, setRows] = useState<Row[]>([]);
  const [mode, setMode] = useState<PaymentMode | null>(null);
  const [note, setNote] = useState('');
  const [saved, setSaved] = useState<SecurityDeposit | null>(null);

  const settled = saved ?? (deposit.status === 'refunded' ? deposit : null);
  const amount = Number(deposit.amount);
  const savedDeductions = settled?.deductions ?? [];
  const recordedRefund = Number(settled?.refund_amount ?? settlementTotals(amount, savedDeductions).refund);
  const { deductions, deducted, refund, error } = reviewDepositDeductions(amount, rows);
  const canSave = !error && (refund === 0 || mode !== null);

  const save = useMutation({
    mutationFn: () => settleSecurityDeposit({ depositId: deposit.id, deductions, refundMode: refund > 0 ? mode : null, note: note.trim() || null }),
    onSuccess: async (d) => {
      setSaved(d);
      await onDone();
    },
  });

  const update = (i: number, patch: Partial<Row>) => setRows((cur) => cur.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  const close = () => { if (!save.isPending) onClose(); };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={close}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          {settled ? (
            <ScrollView>
              <Text style={type.section}>Deposit settlement</Text>
              <Text style={type.small}>{tenantName} \u00b7 {bedLabel}</Text>
              <View style={styles.line}>
                <Text style={type.small}>Deposit received</Text>
                <Text style={styles.money}>{inrExact(amount)}</Text>
              </View>
              {savedDeductions.map((item, index) => (
                <View style={styles.line} key={index}>
                  <Text style={[type.small, styles.reason]}>{item.label}</Text>
                  <Text style={styles.money}>{inrExact(item.amount)}</Text>
                </View>
              ))}
              {!savedDeductions.length ? <Text style={[type.small, { marginTop: 8 }]}>No deductions</Text> : null}
              <View style={styles.line}>
                <Text style={type.small}>{recordedRefund > 0 ? 'Refund recorded' : 'No refund due'}</Text>
                <Text style={styles.money}>{inrExact(recordedRefund)}</Text>
              </View>
              {settled.refund_mode ? <Text style={[type.small, { marginTop: 8 }]}>Paid by {MODES.find((entry) => entry.value === settled.refund_mode)?.label}</Text> : null}
              {settled.settlement_note ? <Text style={[type.small, { marginTop: 8 }]}>{settled.settlement_note}</Text> : null}
              <Button label="Share settlement" style={{ marginTop: 14 }} onPress={async () => {
                const message = settlementText({
                  buildingName,
                  tenantName,
                  bedLabel,
                  amount,
                  deductions: savedDeductions,
                  refundAmount: settled.refund_amount,
                  refundMode: settled.refund_mode,
                  refundedOn: settled.refunded_at,
                  note: settled.settlement_note,
                });
                try {
                  const url = whatsAppUrl(tenantPhone, message);
                  if (url) {
                    try {
                      await Linking.openURL(url);
                      return;
                    } catch {
                      // Open the system share sheet if WhatsApp cannot be opened.
                    }
                  }
                  await Share.share({ message });
                } catch {
                  Alert.alert('Could not share settlement');
                }
              }} />
              <Button label="Done" variant="secondary" style={{ marginTop: 10 }} onPress={onClose} />
            </ScrollView>
          ) : (
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={type.section}>Settle {tenantName.split(' ')[0]}&apos;s deposit</Text>
              <View style={styles.line}>
                <Text style={type.small}>Deposit received</Text>
                <Text style={styles.money}>{inrExact(amount)}</Text>
              </View>

              <Text style={[type.small, { marginTop: 12 }]}>
                {rows.length ? 'Deductions' : 'Leave deductions empty for a full refund.'}
              </Text>
              {rows.map((r, i) => (
                <View key={i} style={styles.row}>
                  <TextInput
                    style={[styles.input, { flex: 1 }]}
                    accessibilityLabel={`Deduction ${i + 1} reason`}
                    placeholder="Reason"
                    value={r.label}
                    maxLength={80}
                    onChangeText={(v) => update(i, { label: v })}
                  />
                  <TextInput
                    style={[styles.input, { width: 96 }]}
                    placeholder="₹"
                    accessibilityLabel={`Deduction ${i + 1} amount`}
                    keyboardType="decimal-pad"
                    value={r.amount}
                    onChangeText={(v) => update(i, { amount: v })}
                  />
                  <Pressable accessibilityRole="button" accessibilityLabel={`Remove deduction ${i + 1}`} onPress={() => setRows((cur) => cur.filter((_, j) => j !== i))} hitSlop={8}>
                    <Text style={styles.remove}>✕</Text>
                  </Pressable>
                </View>
              ))}
              {rows.length < 10 ? (
                <View style={styles.chips}>
                  {[...DEPOSIT_DEDUCTION_REASONS, 'Other'].map((label) => (
                    <Pressable
                      key={label}
                      style={styles.chip}
                      onPress={() => setRows((cur) => [...cur, { label: label === 'Other' ? '' : label, amount: '' }])}
                    >
                      <Text style={styles.chipText}>+ {label}</Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}

              {deducted > 0 ? (
                <View style={styles.line}>
                  <Text style={type.small}>Total deductions</Text>
                  <Text style={styles.money}>{inrExact(deducted)}</Text>
                </View>
              ) : null}
              <View style={styles.line}>
                <Text style={type.small}>Refund to tenant</Text>
                <Text style={styles.money}>{inrExact(refund)}</Text>
              </View>
              <ErrorText message={error} />

              {refund > 0 && !error ? (
                <>
                  <Text style={[type.small, { marginTop: 12 }]}>Send the refund first and choose how you paid.</Text>
                  <View style={styles.chips}>
                    {MODES.map((m) => (
                      <Pressable key={m.value} accessibilityRole="radio" accessibilityState={{ checked: mode === m.value }} style={[styles.chip, mode === m.value && styles.chipOn]} onPress={() => setMode(m.value)}>
                        <Text style={styles.chipText}>{m.label}</Text>
                      </Pressable>
                    ))}
                  </View>
                </>
              ) : null}

              <TextInput style={[styles.input, { marginTop: 10 }]} placeholder="Note (optional)" maxLength={300} value={note} onChangeText={setNote} />

              <Button
                label={save.isPending ? 'Saving\u2026' : refund > 0 ? 'Record refund ' + inrExact(refund) : 'Close deposit'}
                style={{ marginTop: 14 }}
                disabled={!canSave || save.isPending}
                onPress={() => { if (canSave && !save.isPending) save.mutate(); }}
              />
              <Button label="Cancel" variant="secondary" style={{ marginTop: 10 }} disabled={save.isPending} onPress={close} />
              <ErrorText message={save.error ? rpcMessage(save.error, 'Could not settle the deposit') : null} />
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  sheet: { backgroundColor: colors.white, borderRadius: radius.md, padding: 18, maxHeight: '90%' },
  line: {
    marginTop: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: radius.md,
    backgroundColor: colors.paper,
  },
  reason: { flex: 1, marginRight: 8 },
  money: { fontFamily: fonts.mono, fontSize: 16, color: colors.ink },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  input: {
    minHeight: 46,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
    paddingHorizontal: 12,
    fontFamily: fonts.body,
    fontSize: 15,
    color: colors.ink,
  },
  remove: { fontSize: 16, color: colors.inkMuted, paddingHorizontal: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.paper,
  },
  chipOn: { borderColor: colors.ochre, backgroundColor: colors.ochreSoft },
  chipText: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.ink },
});
