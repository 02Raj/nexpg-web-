import { settleSecurityDeposit } from '@/api/nexpg';
import { Button } from '@/components/Button';
import { ErrorText } from '@/components/ErrorText';
import { inrExact, rpcMessage } from '@/lib/format';
import { colors, radius } from '@/theme/tokens';
import { fonts } from '@/theme/fonts';
import { type } from '@/theme/type';
import type { DepositDeduction, PaymentMode, SecurityDeposit } from '@/types/database';
import { settlementText, settlementTotals, whatsAppUrl } from '@nexpg/shared/money-docs';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Linking, Modal, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';

const COMMON = ['Pending rent', 'Electricity dues', 'Damage / repairs', 'Cleaning', 'Key not returned'];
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
  const [mode, setMode] = useState<PaymentMode>('upi');
  const [note, setNote] = useState('');
  const [settled, setSettled] = useState<SecurityDeposit | null>(null);

  const amount = Number(deposit.amount);
  const deductions: DepositDeduction[] = rows
    .map((r) => ({ label: r.label.trim(), amount: Number(r.amount) }))
    .filter((d) => d.label && d.amount > 0);
  const incomplete = rows.some((r) => (r.label.trim() === '') !== (r.amount === '') || (r.amount !== '' && !(Number(r.amount) > 0)));
  const { deducted, refund } = settlementTotals(amount, deductions);
  const tooMuch = deducted > amount;

  const save = useMutation({
    mutationFn: () => settleSecurityDeposit({ depositId: deposit.id, deductions, refundMode: refund > 0 ? mode : null, note: note.trim() || null }),
    onSuccess: async (d) => {
      setSettled(d);
      await onDone();
    },
  });

  const update = (i: number, patch: Partial<Row>) => setRows((cur) => cur.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  const send = () => {
    if (!settled) return;
    const text = settlementText({
      buildingName,
      tenantName,
      bedLabel,
      amount,
      deductions: settled.deductions ?? deductions,
      refundAmount: settled.refund_amount,
      refundMode: settled.refund_mode,
      refundedOn: settled.refunded_at,
      note: settled.settlement_note,
    });
    const url = whatsAppUrl(tenantPhone, text);
    if (url) void Linking.openURL(url);
    else void Share.share({ message: text });
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          {settled ? (
            <>
              <Text style={type.section}>Refund {inrExact(Number(settled.refund_amount ?? refund))}</Text>
              <Text style={[type.small, { marginTop: 6 }]}>
                Send {tenantName.split(' ')[0]} the settlement slip so the deductions are on record.
              </Text>
              <Button label="Send settlement on WhatsApp" variant="success" style={{ marginTop: 14 }} onPress={send} />
              <Button label="Done" variant="secondary" style={{ marginTop: 10 }} onPress={onClose} />
            </>
          ) : (
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={type.section}>Settle {tenantName.split(' ')[0]}&apos;s deposit</Text>
              <View style={styles.line}>
                <Text style={type.small}>Deposit held</Text>
                <Text style={styles.money}>{inrExact(amount)}</Text>
              </View>

              <Text style={[type.small, { marginTop: 12 }]}>
                {rows.length ? 'Deductions' : 'No deductions: the full deposit is refunded.'}
              </Text>
              {rows.map((r, i) => (
                <View key={i} style={styles.row}>
                  <TextInput
                    style={[styles.input, { flex: 1 }]}
                    placeholder="Reason"
                    value={r.label}
                    maxLength={80}
                    onChangeText={(v) => update(i, { label: v })}
                  />
                  <TextInput
                    style={[styles.input, { width: 96 }]}
                    placeholder="₹"
                    keyboardType="decimal-pad"
                    value={r.amount}
                    onChangeText={(v) => update(i, { amount: v.replace(/[^\d.]/g, '') })}
                  />
                  <Pressable onPress={() => setRows((cur) => cur.filter((_, j) => j !== i))} hitSlop={8}>
                    <Text style={styles.remove}>✕</Text>
                  </Pressable>
                </View>
              ))}
              {rows.length < 10 ? (
                <View style={styles.chips}>
                  {[...COMMON, 'Other'].map((label) => (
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

              <View style={styles.line}>
                <Text style={type.small}>Refund to tenant</Text>
                <Text style={styles.money}>{inrExact(tooMuch ? 0 : refund)}</Text>
              </View>
              {tooMuch ? <ErrorText message="Deductions are more than the deposit." /> : null}
              {incomplete ? <ErrorText message="Give each deduction a reason and an amount." /> : null}

              {refund > 0 && !tooMuch ? (
                <View style={styles.chips}>
                  {MODES.map((m) => (
                    <Pressable key={m.value} style={[styles.chip, mode === m.value && styles.chipOn]} onPress={() => setMode(m.value)}>
                      <Text style={styles.chipText}>Paid by {m.label}</Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}

              <TextInput style={[styles.input, { marginTop: 10 }]} placeholder="Note (optional)" maxLength={300} value={note} onChangeText={setNote} />

              <Button
                label={save.isPending ? 'Saving…' : `Settle · refund ${inrExact(tooMuch ? 0 : refund)}`}
                style={{ marginTop: 14 }}
                disabled={tooMuch || incomplete || save.isPending}
                onPress={() => save.mutate()}
              />
              <Button label="Cancel" variant="secondary" style={{ marginTop: 10 }} onPress={onClose} />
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
