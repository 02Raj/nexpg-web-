import { addExpense, deleteExpense, fetchExpenses, fetchProfit } from '@/api/nexpg';
import { Button } from '@/components/Button';
import { ErrorText } from '@/components/ErrorText';
import { Field } from '@/components/Field';
import { Screen } from '@/components/Screen';
import { inr, inrExact, monthLabel, prettyDate, rpcMessage, todayIST } from '@/lib/format';
import { keys, queryClient } from '@/lib/query';
import { useBuilding } from '@/providers/BuildingProvider';
import { colors, radius } from '@/theme/tokens';
import { fonts } from '@/theme/fonts';
import { type } from '@/theme/type';
import type { ExpenseCategory } from '@/types/database';
import { EXPENSE_CATEGORIES, addMonths, expenseCategoryLabel, monthRange } from '@nexpg/shared/operations';
import { useMutation, useQuery } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

export default function ExpensesScreen() {
  const router = useRouter();
  const { building } = useBuilding();
  const buildingId = building?.id ?? '';
  const today = todayIST();
  const thisMonth = `${today.slice(0, 7)}-01`;
  const [month, setMonth] = useState(thisMonth);
  const { start, end } = monthRange(month);

  const [category, setCategory] = useState<ExpenseCategory>('electricity');
  const [amount, setAmount] = useState('');
  const [spentOn, setSpentOn] = useState(today);
  const [note, setNote] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  const list = useQuery({
    queryKey: keys.expenses(buildingId, month),
    queryFn: () => fetchExpenses(buildingId, start, end),
    enabled: Boolean(buildingId),
  });
  const profit = useQuery({
    queryKey: keys.profit(buildingId),
    queryFn: () => fetchProfit(buildingId, 6),
    enabled: Boolean(buildingId),
  });

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['expenses', buildingId] }),
      queryClient.invalidateQueries({ queryKey: keys.profit(buildingId) }),
    ]);

  const amountNum = Number(amount);
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(spentOn) && spentOn <= today;

  const add = useMutation({
    mutationFn: () => addExpense({ buildingId, category, amount: amountNum, spentOn, note }),
    onSuccess: async (row) => {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setMsg(`${expenseCategoryLabel(row.category)} · ${inr(row.amount)} saved.`);
      setAmount('');
      setNote('');
      setMonth(`${row.spent_on.slice(0, 7)}-01`);
      await refresh();
    },
  });

  const remove = useMutation({
    mutationFn: (id: string) => deleteExpense(id),
    onSuccess: refresh,
  });

  const changeMonth = (delta: number) => {
    const next = addMonths(month, delta);
    if (next > thisMonth) return;
    setMonth(next);
    setSpentOn(next === thisMonth ? today : monthRange(next).end);
  };

  if (!building) return null;

  const rows = list.data ?? [];
  const months = profit.data ?? [];
  const current = months.find((m) => m.month === month.slice(0, 7));
  const spent = rows.reduce((sum, r) => sum + Number(r.amount), 0);
  const collected = current?.collected ?? 0;
  const net = collected - spent;

  return (
    <Screen scroll>
      <Pressable onPress={() => router.back()} hitSlop={10}>
        <Text style={styles.back}>Back</Text>
      </Pressable>
      <Text style={type.kicker}>Expenses & profit</Text>

      <View style={styles.monthBar}>
        <Pressable onPress={() => changeMonth(-1)} style={styles.monthBtn} accessibilityLabel="Previous month">
          <Text style={styles.monthArrow}>‹</Text>
        </Pressable>
        <Text style={styles.monthName}>{monthLabel(month)}</Text>
        <Pressable
          onPress={() => changeMonth(1)}
          style={[styles.monthBtn, month === thisMonth && { opacity: 0.3 }]}
          disabled={month === thisMonth}
          accessibilityLabel="Next month"
        >
          <Text style={styles.monthArrow}>›</Text>
        </Pressable>
      </View>

      <View style={styles.summary}>
        <View style={styles.sumCell}>
          <Text style={styles.sumLabel}>Collected</Text>
          <Text style={[styles.sumValue, { color: colors.green }]}>{inr(collected)}</Text>
        </View>
        <View style={styles.sumCell}>
          <Text style={styles.sumLabel}>Expenses</Text>
          <Text style={[styles.sumValue, { color: colors.red }]}>{inr(spent)}</Text>
        </View>
        <View style={styles.sumCell}>
          <Text style={styles.sumLabel}>{net >= 0 ? 'Profit' : 'Loss'}</Text>
          <Text style={[styles.sumValue, { color: net >= 0 ? colors.green : colors.red }]}>{inr(Math.abs(net))}</Text>
        </View>
      </View>

      <Text style={[type.section, { marginTop: 22 }]}>Add an expense</Text>
      <View style={styles.chips}>
        {EXPENSE_CATEGORIES.map((c) => (
          <Pressable
            key={c.value}
            onPress={() => setCategory(c.value)}
            style={[styles.chip, category === c.value && styles.chipOn]}
            accessibilityRole="radio"
            accessibilityState={{ checked: category === c.value }}
          >
            <Text style={[styles.chipText, category === c.value && styles.chipTextOn]}>{c.label}</Text>
          </Pressable>
        ))}
      </View>
      <View style={{ gap: 10 }}>
        <Field
          label="Amount (₹)"
          keyboardType="decimal-pad"
          value={amount}
          onChangeText={(v) => setAmount(v.replace(/[^\d.]/g, ''))}
          placeholder="e.g. 4500"
        />
        <Field
          label="Date (YYYY-MM-DD)"
          value={spentOn}
          onChangeText={setSpentOn}
          keyboardType="numbers-and-punctuation"
          hint={spentOn === today ? 'Today' : undefined}
        />
        <Field label="Note (optional)" value={note} onChangeText={setNote} placeholder="Nov bill, plumber…" maxLength={200} />
        <Button
          label={add.isPending ? 'Saving…' : `Save ${expenseCategoryLabel(category).toLowerCase()} expense`}
          disabled={add.isPending || !(amountNum > 0) || !validDate}
          onPress={() => add.mutate()}
        />
        <ErrorText message={add.error || remove.error ? rpcMessage(add.error || remove.error) : msg} />
      </View>

      <Text style={[type.section, { marginTop: 24, marginBottom: 8 }]}>{monthLabel(month)}</Text>
      {rows.length === 0 ? (
        <Text style={type.bodyMuted}>No expenses recorded for this month yet.</Text>
      ) : (
        rows.map((r) => (
          <View key={r.id} style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>{expenseCategoryLabel(r.category)}</Text>
              <Text style={styles.rowMeta} numberOfLines={1}>
                {prettyDate(r.spent_on)}
                {r.note ? ` · ${r.note}` : ''}
              </Text>
            </View>
            <Text style={styles.rowAmt}>{inrExact(r.amount)}</Text>
            <Pressable
              hitSlop={10}
              onPress={() =>
                Alert.alert('Delete expense?', `${expenseCategoryLabel(r.category)} · ${inr(r.amount)}`, [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Delete', style: 'destructive', onPress: () => remove.mutate(r.id) },
                ])
              }
            >
              <Text style={styles.delete}>✕</Text>
            </Pressable>
          </View>
        ))
      )}

      <Text style={[type.section, { marginTop: 24, marginBottom: 8 }]}>Last 6 months</Text>
      {[...months].reverse().map((m) => (
        <View key={m.month} style={styles.row}>
          <Text style={[styles.rowTitle, { flex: 1 }]}>{monthLabel(`${m.month}-01`)}</Text>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={[styles.rowAmt, { color: m.profit >= 0 ? colors.green : colors.red }]}>
              {m.profit < 0 ? '−' : ''}
              {inr(Math.abs(m.profit))}
            </Text>
            <Text style={styles.rowMeta}>
              {inr(m.collected)} in · {inr(m.expenses)} out
            </Text>
          </View>
        </View>
      ))}
      <View style={{ height: 32 }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: { fontFamily: fonts.bodyMedium, color: colors.ochreDeep, paddingVertical: 12 },
  monthBar: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 6, marginBottom: 14 },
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
  sumValue: { fontFamily: fonts.monoBold, fontSize: 17 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 12 },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  chipOn: { backgroundColor: colors.ink, borderColor: colors.ink },
  chipText: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.ink },
  chipTextOn: { color: colors.paper },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  rowTitle: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.ink },
  rowMeta: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted, marginTop: 2 },
  rowAmt: { fontFamily: fonts.monoBold, fontSize: 15, color: colors.ink },
  delete: { fontSize: 16, color: colors.inkFaint, paddingHorizontal: 4 },
});
