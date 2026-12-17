import {
  deleteExpense,
  deleteStaffMember,
  fetchSalaryPayments,
  fetchStaffMembers,
  paySalary,
  saveStaffMember,
  setStaffMemberActive,
} from '@/api/nexpg';
import { Button } from '@/components/Button';
import { ErrorText } from '@/components/ErrorText';
import { Field } from '@/components/Field';
import { Screen } from '@/components/Screen';
import { inr, monthLabel, prettyDate, rpcMessage, todayIST } from '@/lib/format';
import { keys, queryClient } from '@/lib/query';
import { useBuilding } from '@/providers/BuildingProvider';
import { colors, radius } from '@/theme/tokens';
import { fonts } from '@/theme/fonts';
import { type } from '@/theme/type';
import type { StaffMember, StaffRole } from '@/types/database';
import { STAFF_ROLES, salaryState, staffRoleLabel } from '@nexpg/shared/frontdesk';
import { addMonths } from '@nexpg/shared/operations';
import { useMutation, useQuery } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

export default function StaffScreen() {
  const router = useRouter();
  const { building, isOwner } = useBuilding();
  const buildingId = building?.id ?? '';
  const today = todayIST();
  const thisMonth = `${today.slice(0, 7)}-01`;
  const [month, setMonth] = useState(thisMonth);
  const [editing, setEditing] = useState<StaffMember | 'new' | null>(null);
  const [paying, setPaying] = useState<StaffMember | null>(null);

  const staff = useQuery({
    queryKey: keys.staffMembers(buildingId),
    queryFn: () => fetchStaffMembers(buildingId),
    enabled: Boolean(buildingId) && isOwner,
  });
  const paid = useQuery({
    queryKey: keys.salaries(buildingId, month),
    queryFn: () => fetchSalaryPayments(buildingId, month),
    enabled: Boolean(buildingId) && isOwner,
  });

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: keys.staffMembers(buildingId) }),
      queryClient.invalidateQueries({ queryKey: ['salaries', buildingId] }),
      queryClient.invalidateQueries({ queryKey: ['expenses', buildingId] }),
      queryClient.invalidateQueries({ queryKey: keys.profit(buildingId) }),
    ]);

  const undo = useMutation({ mutationFn: deleteExpense, onSuccess: refresh });
  const toggle = useMutation({
    mutationFn: (v: { id: string; active: boolean }) => setStaffMemberActive(v.id, v.active),
    onSuccess: refresh,
  });

  if (!building) return null;

  const all = staff.data ?? [];
  const active = all.filter((s) => s.active);
  const inactive = all.filter((s) => !s.active);
  const paidMap = paid.data ?? new Map();
  const paidIds = new Set<string>(paidMap.keys());
  const total = active.reduce((sum, s) => sum + Number(s.monthly_salary), 0);
  const paidTotal = [...paidMap.values()].reduce((sum, e) => sum + Number(e.amount), 0);
  const dueCount = active.filter((s) => salaryState(s, month, paidIds, today) === 'due').length;

  return (
    <Screen scroll>
      <Pressable onPress={() => router.back()} hitSlop={10}>
        <Text style={styles.back}>Back</Text>
      </Pressable>
      <Text style={type.kicker}>Staff & salary</Text>
      <Text style={[type.bodyMuted, { marginTop: 4 }]}>
        Cook, cleaner, guard — pay salary in one tap. It is saved as a salary expense, so your profit stays right.
      </Text>

      <View style={styles.monthBar}>
        <Pressable onPress={() => setMonth(addMonths(month, -1))} style={styles.monthBtn} accessibilityLabel="Previous month">
          <Text style={styles.monthArrow}>‹</Text>
        </Pressable>
        <Text style={styles.monthName}>{monthLabel(month)}</Text>
        <Pressable
          onPress={() => month < thisMonth && setMonth(addMonths(month, 1))}
          style={[styles.monthBtn, month === thisMonth && { opacity: 0.3 }]}
          disabled={month === thisMonth}
          accessibilityLabel="Next month"
        >
          <Text style={styles.monthArrow}>›</Text>
        </Pressable>
      </View>

      <View style={styles.summary}>
        <View style={styles.sumCell}>
          <Text style={styles.sumLabel}>Salaries</Text>
          <Text style={styles.sumValue}>{inr(total)}</Text>
        </View>
        <View style={styles.sumCell}>
          <Text style={styles.sumLabel}>Paid</Text>
          <Text style={[styles.sumValue, { color: colors.green }]}>{inr(paidTotal)}</Text>
        </View>
        <View style={styles.sumCell}>
          <Text style={styles.sumLabel}>Due now</Text>
          <Text style={[styles.sumValue, { color: dueCount ? colors.red : colors.ink }]}>{dueCount}</Text>
        </View>
      </View>

      <Button label="+ Add staff member" onPress={() => setEditing('new')} style={{ marginTop: 14, marginBottom: 8 }} />
      <ErrorText
        message={
          staff.error || paid.error || undo.error || toggle.error
            ? rpcMessage(staff.error || paid.error || undo.error || toggle.error)
            : null
        }
      />

      {staff.isLoading ? (
        <Text style={type.bodyMuted}>Loading…</Text>
      ) : active.length === 0 ? (
        <Text style={[type.bodyMuted, { marginTop: 8 }]}>No staff yet. Add your cook, cleaner or guard with their monthly salary.</Text>
      ) : (
        active.map((s) => {
          const state = salaryState(s, month, paidIds, today);
          const payment = paidMap.get(s.id);
          return (
            <View key={s.id} style={styles.card}>
              <Pressable onPress={() => setEditing(s)} style={{ flex: 1 }}>
                <Text style={styles.name}>{s.full_name}</Text>
                <Text style={styles.meta}>
                  {staffRoleLabel(s.role)} · {inr(s.monthly_salary)} · pay day {s.pay_day}
                </Text>
                {payment ? (
                  <Text style={[styles.meta, { color: colors.green }]}>
                    ✓ Paid {inr(payment.amount)} on {prettyDate(payment.spent_on)}
                  </Text>
                ) : state === 'due' ? (
                  <Text style={[styles.meta, { color: colors.red }]}>Salary due</Text>
                ) : (
                  <Text style={styles.meta}>Due on {s.pay_day}</Text>
                )}
              </Pressable>
              <View style={{ gap: 6, alignItems: 'flex-end' }}>
                {payment ? (
                  <Pressable
                    onPress={() =>
                      Alert.alert('Undo salary?', `Remove ${inr(payment.amount)} paid to ${s.full_name}?`, [
                        { text: 'Keep', style: 'cancel' },
                        { text: 'Undo', style: 'destructive', onPress: () => undo.mutate(payment.id) },
                      ])
                    }
                  >
                    <Text style={styles.undo}>Undo</Text>
                  </Pressable>
                ) : (
                  <Pressable style={styles.payBtn} onPress={() => setPaying(s)}>
                    <Text style={styles.payText}>Pay {inr(s.monthly_salary)}</Text>
                  </Pressable>
                )}
                {s.phone ? (
                  <Pressable onPress={() => Linking.openURL(`tel:${s.phone}`)}>
                    <Text style={styles.undo}>Call</Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          );
        })
      )}

      {inactive.length > 0 ? (
        <>
          <Text style={[type.section, { marginTop: 20, marginBottom: 8 }]}>Left the job</Text>
          {inactive.map((s) => (
            <View key={s.id} style={[styles.card, { opacity: 0.7 }]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{s.full_name}</Text>
                <Text style={styles.meta}>{staffRoleLabel(s.role)}</Text>
              </View>
              <Pressable onPress={() => toggle.mutate({ id: s.id, active: true })}>
                <Text style={styles.undo}>Rehire</Text>
              </Pressable>
            </View>
          ))}
        </>
      ) : null}
      <View style={{ height: 32 }} />

      {editing ? (
        <StaffModal
          staff={editing === 'new' ? null : editing}
          buildingId={buildingId}
          onClose={() => setEditing(null)}
          onSaved={refresh}
        />
      ) : null}
      {paying ? (
        <PayModal staff={paying} month={month} today={today} onClose={() => setPaying(null)} onSaved={refresh} />
      ) : null}
    </Screen>
  );
}

function PayModal({
  staff,
  month,
  today,
  onClose,
  onSaved,
}: {
  staff: StaffMember;
  month: string;
  today: string;
  onClose: () => void;
  onSaved: () => Promise<unknown>;
}) {
  const [amount, setAmount] = useState(String(Math.round(Number(staff.monthly_salary))));
  const pay = useMutation({
    mutationFn: () => paySalary({ staffId: staff.id, month, amount: Number(amount), paidOn: today }),
    onSuccess: async () => {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await onSaved();
      onClose();
    },
  });
  return (
    <Modal visible animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <Text style={type.section}>Pay {staff.full_name}</Text>
          <Text style={[type.bodyMuted, { marginVertical: 8 }]}>
            {monthLabel(month)} salary · saved as a salary expense dated today.
          </Text>
          <Field
            label="Amount (₹)"
            keyboardType="number-pad"
            value={amount}
            onChangeText={(v) => setAmount(v.replace(/\D/g, ''))}
            hint={Number(amount) !== Number(staff.monthly_salary) ? `Usual salary ${inr(staff.monthly_salary)}` : undefined}
          />
          <ErrorText message={pay.error ? rpcMessage(pay.error) : null} />
          <View style={{ gap: 8, marginTop: 12 }}>
            <Button
              label={pay.isPending ? 'Saving…' : `Pay ${inr(Number(amount) || 0)}`}
              variant="success"
              disabled={!(Number(amount) > 0) || pay.isPending}
              onPress={() => pay.mutate()}
            />
            <Button label="Cancel" variant="ghost" onPress={onClose} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

function StaffModal({
  staff,
  buildingId,
  onClose,
  onSaved,
}: {
  staff: StaffMember | null;
  buildingId: string;
  onClose: () => void;
  onSaved: () => Promise<unknown>;
}) {
  const [name, setName] = useState(staff?.full_name ?? '');
  const [role, setRole] = useState<StaffRole>(staff?.role ?? 'cook');
  const [phone, setPhone] = useState(staff?.phone ?? '');
  const [salary, setSalary] = useState(staff ? String(Math.round(Number(staff.monthly_salary))) : '');
  const [payDay, setPayDay] = useState(String(staff?.pay_day ?? 1));

  const save = useMutation({
    mutationFn: () =>
      saveStaffMember(
        buildingId,
        { fullName: name, role, phone, monthlySalary: Number(salary), payDay: Number(payDay) },
        staff?.id,
      ),
    onSuccess: async () => {
      await onSaved();
      onClose();
    },
  });
  const leave = useMutation({
    mutationFn: () => setStaffMemberActive(staff!.id, false),
    onSuccess: async () => {
      await onSaved();
      onClose();
    },
  });
  const remove = useMutation({
    mutationFn: () => deleteStaffMember(staff!.id),
    onSuccess: async () => {
      await onSaved();
      onClose();
    },
  });

  const day = Number(payDay);
  const valid =
    name.trim().length >= 1 &&
    Number(salary) > 0 &&
    day >= 1 &&
    day <= 28 &&
    (phone === '' || /^[6-9]\d{9}$/.test(phone));
  const err = save.error || leave.error || remove.error;

  return (
    <Modal visible animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <ScrollView keyboardShouldPersistTaps="handled">
            <Text style={[type.section, { marginBottom: 12 }]}>{staff ? 'Edit staff member' : 'Add staff member'}</Text>
            <Field label="Name" value={name} onChangeText={setName} placeholder="Ramesh" maxLength={80} />
            <Text style={styles.label}>Work</Text>
            <View style={styles.chipRow}>
              {STAFF_ROLES.map((r) => (
                <Pressable key={r.value} onPress={() => setRole(r.value)} style={[styles.chip, role === r.value && styles.chipOn]}>
                  <Text style={[styles.chipText, role === r.value && styles.chipTextOn]}>{r.label}</Text>
                </Pressable>
              ))}
            </View>
            <View style={{ gap: 10 }}>
              <Field
                label="Monthly salary (₹)"
                keyboardType="number-pad"
                value={salary}
                onChangeText={(v) => setSalary(v.replace(/\D/g, ''))}
                placeholder="12000"
              />
              <Field
                label="Pay day (1–28)"
                keyboardType="number-pad"
                value={payDay}
                onChangeText={(v) => setPayDay(v.replace(/\D/g, '').slice(0, 2))}
                hint="We remind you on the dashboard from this day."
              />
              <Field
                label="Phone (optional)"
                keyboardType="phone-pad"
                value={phone}
                onChangeText={(v) => setPhone(v.replace(/\D/g, '').slice(-10))}
                maxLength={10}
              />
            </View>
            <ErrorText message={err ? rpcMessage(err) : null} />
            <View style={{ gap: 8, marginTop: 12 }}>
              <Button label={save.isPending ? 'Saving…' : 'Save'} disabled={!valid || save.isPending} onPress={() => save.mutate()} />
              {staff ? (
                <Button
                  label="Left the job"
                  variant="secondary"
                  onPress={() =>
                    Alert.alert(`${staff.full_name} left?`, 'Past salaries stay in your expenses.', [
                      { text: 'Cancel', style: 'cancel' },
                      { text: 'Yes, left', onPress: () => leave.mutate() },
                      { text: 'Delete completely', style: 'destructive', onPress: () => remove.mutate() },
                    ])
                  }
                />
              ) : null}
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
  monthBar: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14, marginBottom: 14 },
  monthBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthArrow: { fontFamily: fonts.bodySemi, fontSize: 22, color: colors.ink, marginTop: -2 },
  monthName: { fontFamily: fonts.display, fontSize: 24, color: colors.ink, flex: 1, textAlign: 'center' },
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
  sumValue: { fontFamily: fonts.monoBold, fontSize: 17, color: colors.ink },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 16,
    backgroundColor: colors.white,
    padding: 14,
    marginBottom: 10,
  },
  name: { fontFamily: fonts.bodySemi, fontSize: 16, color: colors.ink },
  meta: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted, marginTop: 2 },
  payBtn: { backgroundColor: colors.green, borderRadius: radius.sm, paddingHorizontal: 12, paddingVertical: 9 },
  payText: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.paper },
  undo: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.ochreDeep },
  label: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.inkMuted, marginTop: 14, marginBottom: 8 },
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
  backdrop: { flex: 1, backgroundColor: 'rgba(22,48,43,0.4)', justifyContent: 'flex-end' },
  sheet: {
    maxHeight: '90%',
    backgroundColor: colors.paper,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 20,
  },
});
