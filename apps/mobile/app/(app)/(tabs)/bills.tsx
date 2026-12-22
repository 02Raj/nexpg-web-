import {
  addInvoiceCharge,
  applyLateFees,
  fetchInvoiceCharges,
  fetchInvoices,
  generateInvoices,
  amountPaidOf,
  balanceOf,
  fetchInvoicePayments,
  fetchReceiptInput,
  recordPayment,
  waiveLateFee,
} from '@/api/nexpg';
import { receiptNumber, receiptText } from '@nexpg/shared/receipt';
import type { Building, PaymentMode } from '@/types/database';
import { Button } from '@/components/Button';
import { ErrorText } from '@/components/ErrorText';
import { LoadingState } from '@/components/LoadingState';
import { Screen } from '@/components/Screen';
import { inrExact, monthLabel, rpcMessage, todayIST } from '@/lib/format';
import { keys, queryClient } from '@/lib/query';
import { useBuilding } from '@/providers/BuildingProvider';
import { colors, radius } from '@/theme/tokens';
import { fonts } from '@/theme/fonts';
import { type } from '@/theme/type';
import { useMutation, useQuery } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { Alert, Linking, Modal, Pressable, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { rentReminderUrl } from '@nexpg/shared/reminder';
import { billPayUrl, matchesBillTenant } from '@nexpg/shared/money-docs';
import { useEffect, useState } from 'react';

type Row = Awaited<ReturnType<typeof fetchInvoices>>[number];

export default function BillsScreen() {
  const { building } = useBuilding();
  const period = `${todayIST().slice(0, 8)}01`;
  if (!building) return <LoadingState />;
  return <PropertyBills key={`${building.id}:${period}`} building={building} period={period} />;
}

function PropertyBills({ building, period }: { building: Building; period: string }) {
  const buildingId = building.id;
  const router = useRouter();
  const [search, setSearch] = useState('');

  const [chargeModal, setChargeModal] = useState<{ id: string; tenantName: string } | null>(null);
  const [chargeType, setChargeType] = useState<'meter' | 'custom'>('meter');
  const [prevUnits, setPrevUnits] = useState('');
  const [currUnits, setCurrUnits] = useState('');
  const [ratePerUnit, setRatePerUnit] = useState('10');
  const [customLabel, setCustomLabel] = useState('Maintenance');
  const [customAmount, setCustomAmount] = useState('');

  const meterUnits = Math.max(0, (Number(currUnits) || 0) - (Number(prevUnits) || 0));
  const meterTotal = meterUnits * (Number(ratePerUnit) || 10);

  const q = useQuery({
    queryKey: keys.invoices(buildingId, period),
    queryFn: () => fetchInvoices(buildingId, period),
  });

  const older = useQuery({
    queryKey: [...keys.invoices(buildingId, period), 'earlier-unpaid'],
    queryFn: () => fetchInvoices(buildingId, period, true),
  });

  const invoiceIds = [...(q.data ?? []), ...(older.data ?? [])].map((r) => r.id);
  const charges = useQuery({
    queryKey: ['invoice-charges', buildingId, invoiceIds.join(',')],
    queryFn: () => fetchInvoiceCharges(invoiceIds),
    enabled: invoiceIds.length > 0,
  });

  const payments = useQuery({
    queryKey: ['invoice-payments', buildingId, invoiceIds.join(',')],
    queryFn: () => fetchInvoicePayments(invoiceIds),
    enabled: invoiceIds.length > 0,
  });

  const refreshBills = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: keys.invoices(buildingId, period) }),
      queryClient.invalidateQueries({ queryKey: ['invoice-charges', buildingId] }),
      queryClient.invalidateQueries({ queryKey: ['invoice-payments', buildingId] }),
      queryClient.invalidateQueries({ queryKey: keys.dashboard(buildingId) }),
      queryClient.invalidateQueries({ queryKey: keys.profit(buildingId) }),
    ]);

  /** Opens the Android share sheet (WhatsApp, SMS…) with the receipt text. */
  const shareReceipt = async (paymentId: string) => {
    try {
      const r = await fetchReceiptInput(paymentId);
      await Share.share({ message: receiptText(r.input) });
    } catch (err) {
      Alert.alert('Could not prepare receipt', rpcMessage(err));
    }
  };

  const [partModal, setPartModal] = useState<Row | null>(null);
  const [partAmount, setPartAmount] = useState('');
  const [partMode, setPartMode] = useState<PaymentMode>('upi');
  const paymentBalance = partModal ? balanceOf(partModal) : 0;

  // Late fees are added on the server; check whenever the Bills tab opens.
  useEffect(() => {
    if (!buildingId || !building?.late_fee_enabled) return;
    applyLateFees(buildingId)
      .then((n) => {
        if (n > 0) void refreshBills();
      })
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buildingId, building?.late_fee_enabled]);

  const waive = useMutation({
    mutationFn: (id: string) => waiveLateFee(id),
    onSuccess: refreshBills,
  });

  const pay = useMutation({
    mutationFn: ({ invoice, amount, mode }: { invoice: Row; amount: number; mode: PaymentMode }) =>
      recordPayment({ invoiceId: invoice.id, amount, mode }),
    onSuccess: (paymentId, { amount, invoice }) => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
      setPartModal(null);
      setPartAmount('');
      void refreshBills();
      void queryClient.invalidateQueries({ queryKey: keys.tenant(invoice.tenant_id) });
      void queryClient.invalidateQueries({ queryKey: ['tenant-payments', invoice.tenant_id] });
      Alert.alert('Payment recorded', `${inrExact(amount)} saved with a receipt.`, [
        { text: 'Done', style: 'cancel' },
        { text: 'Share receipt', onPress: () => void shareReceipt(paymentId) },
      ]);
    },
  });

  const addCharge = useMutation({
    mutationFn: ({ id, label, amount }: { id: string; label: string; amount: number }) =>
      addInvoiceCharge(id, label, amount),
    onSuccess: () => {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
      void refreshBills();
      setChargeModal(null);
      setPrevUnits('');
      setCurrUnits('');
      setCustomAmount('');
    },
  });

  const handleAddCharge = () => {
    if (!chargeModal) return;
    if (chargeType === 'meter') {
      if (meterUnits <= 0) return;
      const label = `Electricity (${meterUnits} units @ ₹${ratePerUnit || 10}/unit)`;
      addCharge.mutate({ id: chargeModal.id, label, amount: meterTotal });
    } else {
      const amt = Number(customAmount);
      if (!Number.isFinite(amt) || amt <= 0) return;
      addCharge.mutate({ id: chargeModal.id, label: customLabel.trim() || 'Extra charge', amount: amt });
    }
  };

  const gen = useMutation({
    mutationFn: () => generateInvoices(buildingId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: keys.invoices(buildingId, period) });
      queryClient.invalidateQueries({ queryKey: keys.dashboard(buildingId) });
    },
  });

  if (q.isLoading) return <LoadingState />;
  if (q.isLoadingError) {
    return (
      <Screen scroll>
        <Text style={type.display}>Bills</Text>
        <ErrorText message="Could not load bills. Check your connection and try again." />
        <Button label="Retry" onPress={() => void q.refetch()} style={{ marginTop: 12 }} />
      </Screen>
    );
  }

  const rows = q.data ?? [];
  const olderRows = older.data ?? [];
  const pending = rows.filter((row) => row.status === 'pending');
  const paid = rows.filter((row) => row.status === 'paid');
  const matching = (list: Row[]) => list.filter((row) => matchesBillTenant(row.tenant, search));
  const visibleOlder = matching(olderRows);
  const visiblePending = matching(pending);
  const visiblePaid = matching(paid);
  const hasMatches = visibleOlder.length + visiblePending.length + visiblePaid.length > 0;

  const renderBills = (title: string, list: Row[], unpaid: boolean) => list.length ? (
    <View>
      <Text style={styles.group}>{title} ({list.length})</Text>
      {list.map((inv) => {
        const tenantName = inv.tenant?.full_name ?? 'Tenant';
        const balance = balanceOf(inv);
        const paidSoFar = amountPaidOf(inv);
        const fee = (charges.data?.get(inv.id) ?? []).find((charge) => charge.kind === 'late_fee');
        const reminder = unpaid && inv.tenant?.phone
          ? rentReminderUrl({
              phone: inv.tenant.phone,
              tenantName,
              amount: balance,
              period: inv.billing_period,
              buildingName: building.name,
              payUrl: billPayUrl(building, inv),
              upiId: building.upi_id,
            })
          : null;
        return (
          <View key={inv.id} style={styles.card}>
            <View style={styles.cardTop}>
              <Text accessibilityRole="link" style={styles.name} onPress={() => router.push({ pathname: '/(app)/tenant/[id]', params: { id: inv.tenant_id } })}>{tenantName}</Text>
              <Text style={styles.amt}>{inrExact(unpaid ? balance : inv.amount)}</Text>
            </View>
            <Text style={type.bodyMuted}>
              {monthLabel(inv.billing_period)}
              {unpaid
                ? paidSoFar > 0 && (' \u00b7 ' + inrExact(paidSoFar) + ' already paid')
                : ' \u00b7 ' + (inv.payment_mode === 'upi' ? 'UPI' : inv.payment_mode === 'bank' ? 'Bank transfer' : 'Cash')}
            </Text>
            {inv.is_prorated ? <Text style={styles.prorate}>Pro-rated first month</Text> : null}
            {fee ? (
              <View style={styles.lateRow}>
                <Text style={styles.lateText}>{fee.label} {inrExact(fee.amount)} included</Text>
                {unpaid ? (
                  <Pressable
                    accessibilityRole="button"
                    hitSlop={8}
                    disabled={waive.isPending}
                    onPress={() =>
                      Alert.alert('Waive late fee?', inrExact(fee.amount) + ' will be removed from this bill.', [
                        { text: 'Cancel', style: 'cancel' },
                        { text: 'Waive', onPress: () => waive.mutate(inv.id) },
                      ])
                    }
                  >
                    <Text style={styles.waive}>Waive</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : inv.late_fee_waived ? <Text style={styles.prorate}>Late fee waived</Text> : null}
            {unpaid ? (
              <>
                <Button label="Record payment" disabled={pay.isPending} onPress={() => {
                  pay.reset();
                  setPartAmount(String(balance));
                  setPartMode('upi');
                  setPartModal(inv);
                }} />
                {reminder ? (
                  <Button label="WhatsApp reminder" variant="secondary" onPress={() => {
                    void Linking.openURL(reminder).catch(() => Alert.alert('Could not open WhatsApp'));
                  }} />
                ) : null}
                <Pressable accessibilityRole="button" style={styles.textAction} onPress={() => {
                  addCharge.reset();
                  setChargeModal({ id: inv.id, tenantName });
                }}>
                  <Text style={styles.actionLabel}>Add charge</Text>
                </Pressable>
              </>
            ) : null}
            {(payments.data?.get(inv.id) ?? []).map((payment) => (
              <Pressable accessibilityRole="button" style={styles.textAction} key={payment.id} onPress={() => void shareReceipt(payment.id)}>
                <Text style={styles.actionLabel}>
                  Share receipt {receiptNumber(payment.receipt_no)} \u00b7 {inrExact(payment.amount)}
                </Text>
              </Pressable>
            ))}
          </View>
        );
      })}
    </View>
  ) : null;

  return (
    <Screen scroll>
      <View style={styles.header}>
        <Text style={type.display}>{monthLabel(period)}</Text>
        <View style={styles.summary}>
          <View style={styles.summaryCard}>
            <Text style={type.small}>Earlier unpaid</Text>
            <Text style={styles.summaryAmount}>{older.data ? inrExact(olderRows.reduce((sum, row) => sum + balanceOf(row), 0)) : (older.isError ? 'Unavailable' : 'Loading\u2026')}</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={type.small}>Pending this month</Text>
            <Text style={styles.summaryAmount}>{inrExact(pending.reduce((sum, row) => sum + balanceOf(row), 0))}</Text>
          </View>
        </View>
        <Text style={type.bodyMuted}>Paid on this month&apos;s bills {inrExact(rows.reduce((sum, row) => sum + amountPaidOf(row), 0))}</Text>
        <TextInput
          style={styles.input}
          accessibilityLabel="Find a tenant by name or phone"
          placeholder="Search name or phone"
          placeholderTextColor={colors.inkMuted}
          value={search}
          onChangeText={setSearch}
          returnKeyType="search"
        />
        <Button label={gen.isPending ? 'Generating\u2026' : 'Generate bills'} variant="secondary" onPress={() => gen.mutate()} disabled={gen.isPending} />
        <ErrorText message={gen.error ? rpcMessage(gen.error) : null} />
      </View>

      {older.isError ? (
        <View style={styles.header}>
          <ErrorText message="Could not refresh earlier unpaid bills." />
          <Button label="Retry earlier bills" variant="secondary" onPress={() => void older.refetch()} />
        </View>
      ) : null}
      {search.trim() && !hasMatches && older.isSuccess ? <Text style={type.bodyMuted}>No bills match this search.</Text> : null}
      {renderBills('Unpaid from earlier months', visibleOlder, true)}
      {renderBills('Pending for ' + monthLabel(period), visiblePending, true)}
      {renderBills('Paid for ' + monthLabel(period), visiblePaid, false)}
      {!search.trim() && rows.length === 0 ? <Text style={type.bodyMuted}>No bills for {monthLabel(period)} yet.</Text> : null}

      {partModal ? (
        <Modal visible transparent animationType="fade" onRequestClose={() => { if (!pay.isPending) setPartModal(null); }}>
          <View style={styles.modalBackdrop}>
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Record payment</Text>
                <Pressable accessibilityLabel="Close payment" disabled={pay.isPending} onPress={() => setPartModal(null)} hitSlop={12}>
                  <Text style={styles.closeBtn}>✕</Text>
                </Pressable>
              </View>
              <Text style={styles.modalSub}>
                {partModal.tenant?.full_name ?? 'Tenant'} \u00b7 {monthLabel(partModal.billing_period)} \u00b7 due {inrExact(paymentBalance)}
              </Text>
              <Text style={styles.inputLabel}>Amount received (₹)</Text>
              <TextInput
                style={styles.input}
                keyboardType="decimal-pad"
                placeholder={String(paymentBalance)}
                placeholderTextColor="#777"
                value={partAmount}
                onChangeText={(v) => setPartAmount(v.replace(/[^\d.]/g, ''))}
                autoFocus
              />
              <View style={[styles.tabRow, { marginTop: 12 }]}>
                {(['upi', 'cash', 'bank'] as PaymentMode[]).map((m) => (
                  <Pressable key={m} onPress={() => setPartMode(m)} style={[styles.tab, partMode === m && styles.tabActive]}>
                    <Text style={[styles.tabText, partMode === m && styles.tabTextActive]}>
                      {m === 'upi' ? 'UPI' : m === 'cash' ? 'Cash' : 'Bank'}
                    </Text>
                  </Pressable>
                ))}
              </View>
              {Number(partAmount) > 0 && Number(partAmount) <= paymentBalance ? (
                <Text style={[styles.modalSub, { marginTop: 10 }]}>
                  {inrExact(paymentBalance - Number(partAmount))} will stay due on this bill.
                </Text>
              ) : null}
              <ErrorText message={pay.error ? rpcMessage(pay.error) : null} />
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
                <Button label="Cancel" variant="secondary" style={{ flex: 1 }} disabled={pay.isPending} onPress={() => setPartModal(null)} />
                <Button
                  label={pay.isPending ? 'Saving…' : 'Record'}
                  variant="primary"
                  style={{ flex: 1 }}
                  disabled={pay.isPending || !(Number(partAmount) > 0 && Number(partAmount) <= paymentBalance)}
                  onPress={() => pay.mutate({ invoice: partModal, amount: Number(partAmount), mode: partMode })}
                />
              </View>
            </View>
          </View>
        </Modal>
      ) : null}
      <ErrorText message={waive.error ? rpcMessage(waive.error) : null} />

      {chargeModal ? (
        <Modal
          visible
          transparent
          animationType="fade"
          onRequestClose={() => setChargeModal(null)}
        >
          <View style={styles.modalBackdrop}>
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Add Extra Charge</Text>
                <Pressable onPress={() => setChargeModal(null)} hitSlop={12}>
                  <Text style={styles.closeBtn}>✕</Text>
                </Pressable>
              </View>
              <Text style={styles.modalSub}>For tenant: {chargeModal.tenantName}</Text>

              <View style={styles.tabRow}>
                <Pressable
                  onPress={() => setChargeType('meter')}
                  style={[styles.tab, chargeType === 'meter' && styles.tabActive]}
                >
                  <Text style={[styles.tabText, chargeType === 'meter' && styles.tabTextActive]}>⚡ Electricity</Text>
                </Pressable>
                <Pressable
                  onPress={() => setChargeType('custom')}
                  style={[styles.tab, chargeType === 'custom' && styles.tabActive]}
                >
                  <Text style={[styles.tabText, chargeType === 'custom' && styles.tabTextActive]}>➕ Other</Text>
                </Pressable>
              </View>

              {chargeType === 'meter' ? (
                <View style={{ gap: 10, marginTop: 12 }}>
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.inputLabel}>Previous units</Text>
                      <TextInput
                        style={styles.input}
                        keyboardType="number-pad"
                        placeholder="120"
                        placeholderTextColor="#777"
                        value={prevUnits}
                        onChangeText={setPrevUnits}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.inputLabel}>Current units</Text>
                      <TextInput
                        style={styles.input}
                        keyboardType="number-pad"
                        placeholder="165"
                        placeholderTextColor="#777"
                        value={currUnits}
                        onChangeText={setCurrUnits}
                      />
                    </View>
                  </View>

                  <View>
                    <Text style={styles.inputLabel}>Rate per unit (₹)</Text>
                    <TextInput
                      style={styles.input}
                      keyboardType="number-pad"
                      placeholder="10"
                      placeholderTextColor="#777"
                      value={ratePerUnit}
                      onChangeText={setRatePerUnit}
                    />
                  </View>

                  <View style={styles.calcBox}>
                    <Text style={styles.calcText}>Units consumed: {meterUnits}</Text>
                    <Text style={styles.calcTotal}>Amount: {inrExact(meterTotal)}</Text>
                  </View>
                </View>
              ) : (
                <View style={{ gap: 10, marginTop: 12 }}>
                  <View>
                    <Text style={styles.inputLabel}>Description</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Maintenance / Food / Laundry"
                      placeholderTextColor="#777"
                      value={customLabel}
                      onChangeText={setCustomLabel}
                    />
                  </View>
                  <View>
                    <Text style={styles.inputLabel}>Amount (₹)</Text>
                    <TextInput
                      style={styles.input}
                      keyboardType="number-pad"
                      placeholder="500"
                      placeholderTextColor="#777"
                      value={customAmount}
                      onChangeText={setCustomAmount}
                    />
                  </View>
                </View>
              )}

              <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
                <Button label="Cancel" variant="secondary" style={{ flex: 1 }} onPress={() => setChargeModal(null)} />
                <Button
                  label={addCharge.isPending ? 'Adding…' : 'Add to Bill'}
                  variant="primary"
                  style={{ flex: 1 }}
                  onPress={handleAddCharge}
                  disabled={addCharge.isPending}
                />
              </View>
            </View>
          </View>
        </Modal>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { paddingTop: 16, marginBottom: 18, gap: 10 },
  summary: { flexDirection: 'row', gap: 8 },
  summaryCard: {
    flex: 1,
    padding: 12,
    gap: 4,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
  },
  summaryAmount: { fontFamily: fonts.mono, color: colors.ink, fontSize: 16 },
  textAction: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
  actionLabel: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.ochreDeep },
  lateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.md,
    backgroundColor: colors.redSoft,
  },
  lateText: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.red },
  waive: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.red, textDecorationLine: 'underline' },
  group: {
    ...type.kicker,
    marginTop: 8,
    marginBottom: 8,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 14,
    marginBottom: 10,
    gap: 8,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: 12,
  },
  name: {
    fontFamily: fonts.bodySemi,
    fontSize: 16,
    color: colors.ink,
    flex: 1,
  },
  amt: {
    fontFamily: fonts.mono,
    fontSize: 16,
    color: colors.ink,
  },
  prorate: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.ochreDeep,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalCard: {
    backgroundColor: colors.white,
    borderRadius: radius.lg ?? 16,
    padding: 20,
    width: '100%',
    maxWidth: 380,
    borderWidth: 1,
    borderColor: colors.line,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    fontFamily: fonts.bodySemi,
    fontSize: 18,
    color: colors.ink,
  },
  modalSub: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.inkMuted ?? '#666',
    marginTop: 4,
    marginBottom: 14,
  },
  closeBtn: {
    fontSize: 18,
    color: colors.inkMuted ?? '#888',
    padding: 4,
  },
  tabRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 6,
  },
  tab: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: radius.sm ?? 8,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    backgroundColor: colors.paper,
  },
  tabActive: {
    borderColor: colors.ink,
    backgroundColor: colors.ink,
  },
  tabText: {
    fontFamily: fonts.bodySemi,
    fontSize: 13,
    color: colors.ink,
  },
  tabTextActive: {
    color: colors.white,
  },
  inputLabel: {
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    color: colors.ink,
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.sm ?? 8,
    padding: 10,
    fontSize: 14,
    fontFamily: fonts.body,
    color: colors.ink,
    backgroundColor: colors.white,
  },
  calcBox: {
    backgroundColor: 'rgba(34, 197, 94, 0.1)',
    borderRadius: radius.sm ?? 8,
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.3)',
    padding: 10,
    marginTop: 4,
  },
  calcText: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.ink,
  },
  calcTotal: {
    fontFamily: fonts.bodySemi,
    fontSize: 15,
    color: colors.green,
    marginTop: 2,
  },
});
