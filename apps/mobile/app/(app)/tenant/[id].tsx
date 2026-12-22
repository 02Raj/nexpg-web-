import {
  balanceOf,
  fetchOccupancy,
  fetchTenantDetail,
  fetchTenantPayments,
  recordPayment,
  setMoveOut,
  transferTenant,
  vacateTenant,
} from '@/api/nexpg';
import { todayIST } from '@/lib/format';
import { useState } from 'react';
import type { PaymentMode } from '@/types/database';
import { Button } from '@/components/Button';
import { ErrorText } from '@/components/ErrorText';
import { LoadingState } from '@/components/LoadingState';
import { Screen } from '@/components/Screen';
import { SecurityChip } from '@/components/SecurityChip';
import { SettleDepositSheet } from '@/components/SettleDepositSheet';
import { billPayUrl, buildStatement, depositReceiptText, settlementTotals, statementText, whatsAppUrl } from '@nexpg/shared/money-docs';
import { TenantDocuments } from '@/components/TenantDocuments';
import { inrExact, prettyDate, rpcMessage } from '@/lib/format';
import { keys, queryClient } from '@/lib/query';
import { useBuilding } from '@/providers/BuildingProvider';
import { colors, radius } from '@/theme/tokens';
import { fonts } from '@/theme/fonts';
import { type } from '@/theme/type';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Alert, Linking, Modal, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';

export default function TenantProfileScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { building, isOwner } = useBuilding();
  const q = useQuery({
    queryKey: keys.tenant(id),
    queryFn: () => fetchTenantDetail(id),
    enabled: Boolean(id),
  });

  const payments = useQuery({
    queryKey: ['tenant-payments', id],
    queryFn: () => fetchTenantPayments(id),
    enabled: Boolean(id) && isOwner,
  });

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: keys.tenant(id) }),
      queryClient.invalidateQueries({ queryKey: ['tenant-payments', id] }),
      queryClient.invalidateQueries({ queryKey: ['refunds', building?.id] }),
      queryClient.invalidateQueries({ queryKey: keys.dashboard(building?.id ?? '') }),
      queryClient.invalidateQueries({ queryKey: keys.profit(building?.id ?? '') }),
      queryClient.invalidateQueries({ queryKey: keys.occupancy(building?.id ?? '') }),
      queryClient.invalidateQueries({ queryKey: ['invoices', building?.id ?? ''] }),
      queryClient.invalidateQueries({ queryKey: ['invoice-payments', building?.id ?? ''] }),
    ]);
  };

  const [showMove, setShowMove] = useState(false);
  const [showLeave, setShowLeave] = useState(false);
  const [showSettle, setShowSettle] = useState(false);
  const beds = useQuery({
    queryKey: keys.occupancy(building?.id ?? ''),
    queryFn: () => fetchOccupancy(building!.id),
    enabled: showMove && Boolean(building?.id),
  });

  const move = useMutation({
    mutationFn: (bedId: string) => transferTenant(id, bedId),
    onSuccess: async () => {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setShowMove(false);
      await invalidate();
    },
  });

  const leave = useMutation({
    mutationFn: (date: string | null) => setMoveOut(id, date),
    onSuccess: async () => {
      setShowLeave(false);
      await invalidate();
    },
  });

  const vacate = useMutation({
    mutationFn: () => vacateTenant(id),
    onSuccess: async () => {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => undefined);
      if (isOwner && q.data?.deposit?.status === 'held') setShowSettle(true);
      await invalidate();
    },
  });

  const pay = useMutation({
    mutationFn: ({ invoiceId, amount, mode }: { invoiceId: string; amount: number; mode: PaymentMode }) =>
      recordPayment({ invoiceId, amount, mode }),
    onSuccess: invalidate,
  });

  if (q.isLoading) return <LoadingState />;
  if (q.error || !q.data) {
    return (
      <Screen>
        <View style={{ padding: 22 }}>
          <ErrorText message={rpcMessage(q.error, 'Tenant not found')} />
        </View>
      </Screen>
    );
  }

  const { tenant, deposit, invoices, bedLabel } = q.data;

  const buildingName = building?.name ?? 'PG';
  /** WhatsApp when the number is a valid Indian mobile; otherwise the share sheet. */
  const sendText = (text: string) => {
    const url = whatsAppUrl(tenant.phone, text);
    if (url) void Linking.openURL(url);
    else void Share.share({ message: text });
  };
  const sendStatement = () => {
    const st = buildStatement(invoices, payments.data ?? []);
    const pending = invoices.filter((i) => i.status === 'pending');
    sendText(
      statementText({
        buildingName,
        tenantName: tenant.full_name,
        bedLabel,
        asOf: todayIST(),
        statement: st,
        deposit,
        payUrl: pending.length === 1 ? billPayUrl(building, pending[0]) : null,
      }),
    );
  };
  const sendDepositDoc = () => {
    if (!deposit) return;
    sendText(depositReceiptText({
      buildingName,
      tenantName: tenant.full_name,
      bedLabel,
      amount: Number(deposit.amount),
      receivedOn: deposit.received_on ?? tenant.join_date,
    }));
  };
  const refunded = deposit?.status === 'refunded'
    ? Number(deposit.refund_amount ?? settlementTotals(deposit.amount, deposit.deductions ?? []).refund)
    : null;

  const confirmVacate = () => {
    Alert.alert(
      'Vacate this tenant?',
      'The bed will be freed. Future rent invoices will stop. Security deposit will move to Refund due.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Vacate', style: 'destructive', onPress: () => vacate.mutate() },
      ],
    );
  };

  return (
    <Screen scroll>
      <Pressable onPress={() => router.back()} style={{ paddingTop: 8, paddingBottom: 12 }}>
        <Text style={[type.small, { color: colors.ochreDeep }]}>Back</Text>
      </Pressable>
      <Text style={type.kicker}>{bedLabel}</Text>
      <Text style={type.display}>{tenant.full_name}</Text>
      <Text style={[type.bodyMuted, { marginTop: 4 }]}>{tenant.phone}</Text>
      <Text style={[type.small, { marginTop: 6 }]}>
        {tenant.status === 'active' ? 'Active' : 'Vacated'} · Joined {prettyDate(tenant.join_date)}
      </Text>
      {tenant.status === 'active' && tenant.move_out_on ? (
        <Text style={[type.small, { marginTop: 4, color: colors.ochreDeep }]}>Leaving {prettyDate(tenant.move_out_on)}</Text>
      ) : null}
      {tenant.status === 'active' ? (
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
          <Button label="Change bed" variant="secondary" style={{ flex: 1 }} onPress={() => setShowMove(true)} />
          <Button
            label={tenant.move_out_on ? 'Move-out date' : 'Set move-out'}
            variant="secondary"
            style={{ flex: 1 }}
            onPress={() => setShowLeave(true)}
          />
        </View>
      ) : null}

      <View style={styles.rentBox}>
        <Text style={type.kicker}>Monthly rent</Text>
        <Text style={type.amountLg}>{inrExact(tenant.monthly_rent)}</Text>
      </View>

      <TenantDocuments tenant={tenant} />

      {isOwner ? (
      <>
      <View style={styles.secBox}>
        <View style={styles.secRow}>
          <Text style={type.section}>Security deposit</Text>
          {deposit ? <SecurityChip status={deposit.status} /> : null}
        </View>
        <Text style={type.amount}>{inrExact(deposit?.amount ?? 0)}</Text>
        {refunded !== null ? (
          <>
            <Text style={type.small}>
              {refunded > 0 ? 'Refund recorded ' + inrExact(refunded) : 'No refund due'}
              {deposit?.refunded_at ? ' \u00b7 ' + prettyDate(deposit.refunded_at.slice(0, 10)) : ''}
            </Text>
            <Button label="View and share settlement" variant="secondary" onPress={() => setShowSettle(true)} style={{ marginTop: 8 }} />
          </>
        ) : deposit?.status === 'refund_due' ? (
          <Button label="Review deposit refund" variant="secondary" onPress={() => setShowSettle(true)} style={{ marginTop: 12 }} />
        ) : deposit && Number(deposit.amount) > 0 ? (
          <Button
            label="Send deposit receipt"
            variant="ghost"
            onPress={sendDepositDoc}
            style={{ marginTop: 8 }}
          />
        ) : null}
      </View>

      <Button label="Send account statement" variant="secondary" onPress={sendStatement} style={{ marginTop: 14 }} />

      <Text style={[type.section, { marginTop: 22, marginBottom: 10 }]}>Bills</Text>
      {invoices.length === 0 ? (
        <Text style={type.bodyMuted}>No rent invoices yet.</Text>
      ) : (
        invoices.map((inv) => (
          <View key={inv.id} style={styles.inv}>
            <View style={{ flex: 1 }}>
              <Text style={styles.invAmt}>
                {inv.status === 'pending' && balanceOf(inv) < Number(inv.amount)
                  ? `${inrExact(balanceOf(inv))} due of ${inrExact(inv.amount)}`
                  : inrExact(inv.amount)}
              </Text>
              <Text style={type.small}>
                {inv.billing_period.slice(0, 7)}
                {inv.is_prorated ? ' · Pro-rated' : ''} · {inv.status === 'paid' ? inv.payment_mode?.toUpperCase() : 'Pending'}
              </Text>
            </View>
            {inv.status === 'pending' ? (
              <View style={{ gap: 6, width: 120 }}>
                <Button
                  label="UPI"
                  variant="success"
                  onPress={() => pay.mutate({ invoiceId: inv.id, amount: balanceOf(inv), mode: 'upi' })}
                />
                <Button
                  label="Cash"
                  variant="ghost"
                  onPress={() => pay.mutate({ invoiceId: inv.id, amount: balanceOf(inv), mode: 'cash' })}
                />
                <Button label="Bank" variant="ghost" onPress={() => pay.mutate({ invoiceId: inv.id, amount: balanceOf(inv), mode: 'bank' })} />
              </View>
            ) : null}
          </View>
        ))
      )}
      </>
      ) : null}

      {tenant.status === 'active' ? (
        <Button
          label={vacate.isPending ? 'Checking out…' : isOwner ? 'Vacate' : 'Check out tenant'}
          variant="danger"
          onPress={confirmVacate}
          disabled={vacate.isPending}
          style={{ marginTop: 28 }}
        />
      ) : null}
      <ErrorText
        message={
          vacate.error || pay.error || move.error || leave.error
            ? rpcMessage(vacate.error || pay.error || move.error || leave.error)
            : null
        }
      />

      {showMove ? (
        <Modal visible transparent animationType="fade" onRequestClose={() => setShowMove(false)}>
          <View style={styles.backdrop}>
            <View style={styles.sheet}>
              <Text style={type.section}>Move {tenant.full_name.split(' ')[0]} to an empty bed</Text>
              <Text style={[type.small, { marginTop: 4 }]}>Bills, deposit and history stay with the tenant.</Text>
              <ScrollView style={{ maxHeight: 320, marginTop: 12 }} contentContainerStyle={{ gap: 8 }}>
                {beds.isLoading ? <Text style={type.bodyMuted}>Loading beds…</Text> : null}
                {(beds.data ?? []).filter((b) => b.status === 'empty').length === 0 && !beds.isLoading ? (
                  <Text style={type.bodyMuted}>No empty beds in this property.</Text>
                ) : null}
                {(beds.data ?? [])
                  .filter((b) => b.status === 'empty')
                  .map((b) => (
                    <Pressable
                      key={b.id}
                      style={styles.bedOpt}
                      disabled={move.isPending}
                      onPress={() =>
                        Alert.alert('Move tenant?', `${tenant.full_name} → ${b.room_name} · Bed ${b.label}`, [
                          { text: 'Cancel', style: 'cancel' },
                          { text: 'Move', onPress: () => move.mutate(b.id) },
                        ])
                      }
                    >
                      <Text style={styles.bedOptText}>
                        {b.room_name} · Bed {b.label}
                      </Text>
                    </Pressable>
                  ))}
              </ScrollView>
              <Button label="Close" variant="secondary" style={{ marginTop: 14 }} onPress={() => setShowMove(false)} />
            </View>
          </View>
        </Modal>
      ) : null}

      {isOwner && showSettle && deposit && (deposit.status === 'refund_due' || deposit.status === 'refunded') ? (
        <SettleDepositSheet
          key={deposit.id}
          deposit={deposit}
          tenantName={tenant.full_name}
          tenantPhone={tenant.phone}
          bedLabel={bedLabel}
          buildingName={buildingName}
          onClose={() => setShowSettle(false)}
          onDone={invalidate}
        />
      ) : null}

      {showLeave ? (
        <Modal visible transparent animationType="fade" onRequestClose={() => setShowLeave(false)}>
          <View style={styles.backdrop}>
            <View style={styles.sheet}>
              <Text style={type.section}>When is {tenant.full_name.split(' ')[0]} leaving?</Text>
              <Text style={[type.small, { marginTop: 4 }]}>
                The bed shows “Leaving soon” so you can find the next tenant early.
              </Text>
              <View style={{ gap: 8, marginTop: 14 }}>
                {moveOutOptions().map((o) => (
                  <Pressable key={o.date} style={styles.bedOpt} disabled={leave.isPending} onPress={() => leave.mutate(o.date)}>
                    <Text style={styles.bedOptText}>
                      {o.label} · {prettyDate(o.date)}
                    </Text>
                  </Pressable>
                ))}
              </View>
              {tenant.move_out_on ? (
                <Button
                  label="Cancel notice"
                  variant="ghost"
                  style={{ marginTop: 10 }}
                  onPress={() => leave.mutate(null)}
                  disabled={leave.isPending}
                />
              ) : null}
              <Button label="Close" variant="secondary" style={{ marginTop: 10 }} onPress={() => setShowLeave(false)} />
            </View>
          </View>
        </Modal>
      ) : null}
    </Screen>
  );
}

function addDays(iso: string, days: number) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function moveOutOptions() {
  const today = todayIST();
  const [y, m] = today.split('-').map(Number);
  const endOfMonth = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
  const endOfNext = new Date(Date.UTC(y, m + 1, 0)).toISOString().slice(0, 10);
  return [
    { label: 'In 15 days', date: addDays(today, 15) },
    { label: 'In 30 days', date: addDays(today, 30) },
    { label: 'End of this month', date: endOfMonth },
    { label: 'End of next month', date: endOfNext },
  ].filter((o, i, all) => o.date >= today && all.findIndex((x) => x.date === o.date) === i);
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  sheet: { backgroundColor: colors.white, borderRadius: radius.md, padding: 18 },
  bedOpt: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.paper,
  },
  bedOptText: { fontFamily: fonts.bodySemi, fontSize: 14, color: colors.ink },
  rentBox: {
    marginTop: 22,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.line,
    gap: 4,
  },
  secBox: {
    marginTop: 18,
    backgroundColor: colors.white,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 14,
    gap: 6,
  },
  secRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  inv: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  invAmt: {
    fontFamily: fonts.mono,
    fontSize: 16,
    color: colors.ink,
  },
});
