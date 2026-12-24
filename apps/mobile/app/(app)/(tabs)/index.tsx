import {
  fetchDashboard,
  fetchEnquiries,
  fetchProfit,
  fetchSalaryPayments,
  fetchStaffMembers,
  generateInvoices,
  maybeGenerateInvoices,
} from '@/api/nexpg';
import { enquiriesNeedingAction, enquiryCounts, enquiryDue, salaryState } from '@nexpg/shared/frontdesk';
import { BedGrid } from '@/components/BedGrid';
import { Button } from '@/components/Button';
import { ErrorText } from '@/components/ErrorText';
import { LoadingState } from '@/components/LoadingState';
import { PaperGrain } from '@/components/PaperGrain';
import { Screen } from '@/components/Screen';
import { inr, monthLabel, prettyDate, rpcMessage, todayIST } from '@/lib/format';
import { keys, queryClient } from '@/lib/query';
import { useBuilding } from '@/providers/BuildingProvider';
import { colors, radius } from '@/theme/tokens';
import { fonts } from '@/theme/fonts';
import { type } from '@/theme/type';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';

export default function DashboardScreen() {
  const router = useRouter();
  const { building, buildings, showSwitcher, selectBuilding, isOwner } = useBuilding();
  const buildingId = building?.id ?? '';

  const profit = useQuery({
    queryKey: keys.profit(buildingId),
    queryFn: () => fetchProfit(buildingId, 6),
    enabled: Boolean(buildingId) && isOwner,
  });
  const [flash, setFlash] = useState<string | null>(null);
  const enquiries = useQuery({
    queryKey: keys.enquiries(buildingId),
    queryFn: () => fetchEnquiries(buildingId),
    enabled: Boolean(buildingId),
    retry: false,
  });
  const salaryMonth = `${todayIST().slice(0, 7)}-01`;
  const staffMembers = useQuery({
    queryKey: keys.staffMembers(buildingId),
    queryFn: () => fetchStaffMembers(buildingId),
    enabled: Boolean(buildingId) && isOwner,
    retry: false,
  });
  const salaries = useQuery({
    queryKey: keys.salaries(buildingId, salaryMonth),
    queryFn: () => fetchSalaryPayments(buildingId, salaryMonth),
    enabled: Boolean(buildingId) && isOwner && staffMembers.isSuccess,
    retry: false,
  });

  const dash = useQuery({
    queryKey: keys.dashboard(buildingId),
    queryFn: () => fetchDashboard(buildingId),
    enabled: Boolean(buildingId),
  });

  useEffect(() => {
    // Billing and automatic late fees run with the owner's session only.
    if (!buildingId || !isOwner) return;
    maybeGenerateInvoices(buildingId)
      .then((n) => {
        if (n > 0) {
          queryClient.invalidateQueries({ queryKey: keys.dashboard(buildingId) });
        }
      })
      .catch(() => undefined);
  }, [buildingId, isOwner]);

  const gen = useMutation({
    mutationFn: () => generateInvoices(buildingId),
    onSuccess: async (n) => {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setFlash(n === 0 ? 'Bills for this month are already generated.' : `${n} invoice${n === 1 ? '' : 's'} created.`);
      queryClient.invalidateQueries({ queryKey: keys.dashboard(buildingId) });
      queryClient.invalidateQueries({ queryKey: keys.invoices(buildingId, dash.data?.period ?? '') });
    },
  });

  if (!building || dash.isLoading) return <LoadingState />;
  if (dash.error) {
    return (
      <Screen>
        <View style={{ padding: 22 }}>
          <ErrorText message={rpcMessage(dash.error)} />
        </View>
      </Screen>
    );
  }

  const d = dash.data!;
  const totalBeds = d.occupied + d.empty;
  const occupancyRate = totalBeds ? Math.round((d.occupied / totalBeds) * 100) : 0;
  const thisMonth = profit.data?.[profit.data.length - 1];
  const today = todayIST();
  const enquiryList = enquiries.data ?? [];
  const enquiryTodo = enquiriesNeedingAction(enquiryList, today).slice(0, 3);
  const openEnquiries = enquiryCounts(enquiryList).open;
  const salaryPaidIds = new Set<string>(salaries.data ? salaries.data.keys() : []);
  const salaryDue = salaries.isSuccess
    ? (staffMembers.data ?? []).filter((s) => s.active && salaryState(s, salaryMonth, salaryPaidIds, today) === 'due')
    : [];

  // One clear next step until the first bill exists.
  const nextStep =
    totalBeds === 0
      ? {
          title: 'Add your rooms',
          text: 'Rooms and beds come first. Then you can add the people staying in them.',
          label: 'Add rooms',
          onPress: () => router.push({ pathname: '/(app)/onboarding/rooms', params: { buildingId } }),
        }
      : d.occupied === 0
        ? {
            title: 'Who is staying in these beds?',
            text: `${totalBeds} bed${totalBeds === 1 ? ' is' : 's are'} ready. Add your tenants with name, mobile and rent.`,
            label: 'Add my tenants',
            onPress: () => router.push('/(app)/tenant/new'),
          }
        : d.invoiceCount === 0
          ? {
              title: `Create ${monthLabel(d.period)} rent bills`,
              text: `Nobody is billed for this month yet. Create the bills to see who has paid. Otherwise they are created when you open the app on or after day ${building.billing_date}.`,
              label: gen.isPending ? 'Creating…' : 'Create this month’s bills',
              onPress: () => gen.mutate(),
            }
          : null;

  return (
    <Screen scroll>
      <View style={styles.header}>
        <PaperGrain />
        {showSwitcher ? (
          <View style={styles.switcher}>
            {buildings.map((b) => (
              <Pressable
                key={b.id}
                onPress={() => selectBuilding(b.id)}
                style={[styles.chip, b.id === building.id && styles.chipOn]}
              >
                <Text style={[styles.chipText, b.id === building.id && styles.chipTextOn]}>{b.name}</Text>
              </Pressable>
            ))}
          </View>
        ) : (
          <Text style={[type.kicker, styles.kickerLight]}>{building.city}</Text>
        )}
        <Text style={[type.display, styles.titleLight]}>{building.name}</Text>
        <Text style={styles.periodLight}>{monthLabel(d.period)} · live overview</Text>
        <View style={styles.heroSummary}>
          <View>
            <Text style={styles.heroLabel}>Occupancy</Text>
            <Text style={styles.heroValue}>{occupancyRate}%</Text>
          </View>
          <View style={styles.heroRule} />
          {isOwner ? (
            <View>
              <Text style={styles.heroLabel}>Collected</Text>
              <Text style={styles.heroValue}>{inr(d.collected)}</Text>
            </View>
          ) : (
            <View>
              <Text style={styles.heroLabel}>Empty beds</Text>
              <Text style={styles.heroValue}>{d.empty}</Text>
            </View>
          )}
        </View>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${occupancyRate}%` }]} />
        </View>
      </View>

      {isOwner && nextStep ? (
        <View style={[styles.panel, { marginTop: 0, marginBottom: 18 }]}>
          <Text style={type.section}>{nextStep.title}</Text>
          <Text style={type.bodyMuted}>{nextStep.text}</Text>
          <Button label={nextStep.label} onPress={nextStep.onPress} disabled={gen.isPending} />
        </View>
      ) : null}

      <View style={styles.stats}>
        <View style={styles.stat}>
          <Text style={styles.statNum}>{d.occupied}</Text>
          <Text style={styles.statLabel}>Occupied</Text>
        </View>
        <View style={styles.rule} />
        <View style={styles.stat}>
          <Text style={[styles.statNum, { color: colors.red }]}>{d.empty}</Text>
          <Text style={styles.statLabel}>Empty</Text>
        </View>
      </View>

      {isOwner ? (
      <View style={styles.money}>
        <Text style={type.kicker}>Needs attention</Text>
        <Text style={type.amountLg}>{inr(d.pending)}</Text>
        <Text style={type.small}>Pending this month</Text>
        <View style={styles.alerts}>
          <Text style={styles.alert}>
            Pending {inr(d.pending)}
            {d.pendingCount ? ` · ${d.pendingCount}` : ''}
          </Text>
          <Text style={[styles.alert, { color: colors.ochreDeep }]}>
            Security refund due {inr(d.refundDueAmount)}
            {d.refundDueCount ? ` · ${d.refundDueCount}` : ''}
          </Text>
        </View>
        {salaryDue.length > 0 ? (
          <Pressable onPress={() => router.push('/(app)/staff')}>
            <Text style={[styles.alert, { color: colors.ochreDeep }]}>
              Salary due {inr(salaryDue.reduce((sum, s) => sum + Number(s.monthly_salary), 0))} · {salaryDue.length} ›
            </Text>
          </Pressable>
        ) : null}
        {thisMonth ? (
          <Pressable onPress={() => router.push('/(app)/expenses')} style={styles.profitRow}>
            <Text style={styles.profitLabel}>
              {thisMonth.profit >= 0 ? 'Profit' : 'Loss'} this month after {inr(thisMonth.expenses)} expenses
            </Text>
            <Text style={[styles.profitValue, { color: thisMonth.profit >= 0 ? colors.green : colors.red }]}>
              {inr(Math.abs(thisMonth.profit))} ›
            </Text>
          </Pressable>
        ) : null}
      </View>
      ) : null}

      <View style={styles.actions}>
        <Button
          label={isOwner ? 'Add tenant' : 'Check in tenant'}
          onPress={() => router.push('/(app)/tenant/new')}
          style={{ flex: 1 }}
        />
        {isOwner ? (
          <Button
            label={gen.isPending ? 'Billing…' : 'Generate bills'}
            variant="secondary"
            disabled={gen.isPending}
            onPress={() => gen.mutate()}
            style={{ flex: 1 }}
          />
        ) : (
          <Button label="Maintenance" variant="secondary" onPress={() => router.push('/(app)/tickets')} style={{ flex: 1 }} />
        )}
      </View>
      <ErrorText message={gen.error ? rpcMessage(gen.error) : flash} />

      {enquiries.isSuccess ? (
        <Pressable onPress={() => router.push('/(app)/enquiries')} style={styles.panel}>
          <View style={styles.panelHead}>
            <Text style={type.section}>Enquiries</Text>
            <Text style={styles.panelLink}>{openEnquiries ? `${openEnquiries} open ›` : 'Add ›'}</Text>
          </View>
          {enquiryTodo.length === 0 ? (
            <Text style={type.small}>
              {openEnquiries ? 'No calls or visits due today.' : 'Note every call and walk-in so no lead is forgotten.'}
            </Text>
          ) : (
            enquiryTodo.map((e) => {
              const due = enquiryDue(e, today);
              return (
                <View key={e.id} style={styles.panelRow}>
                  <Text style={styles.panelName}>{e.full_name}</Text>
                  <Text style={[styles.panelMeta, due?.tone === 'overdue' && { color: colors.red }]}>{due?.text}</Text>
                </View>
              );
            })
          )}
        </Pressable>
      ) : null}

      {d.leavingSoon.length > 0 ? (
        <View style={styles.panel}>
          <Text style={type.section}>Leaving soon</Text>
          {d.leavingSoon.slice(0, 5).map((l) => (
            <Pressable key={l.tenantId} onPress={() => router.push(`/(app)/tenant/${l.tenantId}`)} style={styles.panelRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.panelName}>{l.name}</Text>
                <Text style={styles.panelMeta}>{l.bed}</Text>
              </View>
              <Text style={[styles.panelMeta, { color: l.date <= today ? colors.red : colors.ochreDeep }]}>
                {prettyDate(l.date)}
              </Text>
            </Pressable>
          ))}
          <Text style={type.small}>Show these beds to new enquiries — they free up soon.</Text>
        </View>
      ) : null}

      <View style={styles.gridBlock}>
        <Text style={type.section}>Beds</Text>
        {d.occupancy.length === 0 ? (
          <Text style={type.bodyMuted}>Add rooms first — go to the More tab.</Text>
        ) : (
          <BedGrid
            beds={d.occupancy}
            onSelect={(bed) => {
              if (bed.tenant) router.push(`/(app)/tenant/${bed.tenant.id}`);
              else router.push({ pathname: '/(app)/tenant/new', params: { bedId: bed.id } });
            }}
          />
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingTop: 24,
    paddingHorizontal: 22,
    paddingBottom: 22,
    overflow: 'hidden',
    minHeight: 250,
    gap: 4,
    borderRadius: 24,
    backgroundColor: colors.ink,
    marginTop: 8,
    marginBottom: 18,
  },
  kickerLight: { color: '#E6A35D' },
  titleLight: { color: colors.paper, marginTop: 4 },
  periodLight: { fontFamily: fonts.body, fontSize: 13, color: 'rgba(247,245,241,0.58)' },
  heroSummary: { flexDirection: 'row', alignItems: 'center', marginTop: 24, gap: 20 },
  heroLabel: { fontFamily: fonts.bodyMedium, fontSize: 10, color: 'rgba(247,245,241,0.5)', textTransform: 'uppercase', letterSpacing: 1 },
  heroValue: { fontFamily: fonts.monoBold, fontSize: 24, color: colors.paper, marginTop: 5 },
  heroRule: { width: 1, height: 38, backgroundColor: 'rgba(247,245,241,0.12)' },
  progressTrack: { height: 7, borderRadius: 99, backgroundColor: 'rgba(247,245,241,0.1)', marginTop: 18, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 99, backgroundColor: colors.ochre },
  switcher: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
  },
  chipOn: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  chipText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    color: colors.inkMuted,
  },
  chipTextOn: {
    color: colors.paper,
  },
  stats: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 18,
    paddingHorizontal: 18,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 18,
    backgroundColor: colors.white,
  },
  stat: {
    flex: 1,
  },
  rule: {
    width: 1,
    height: 36,
    backgroundColor: colors.line,
  },
  statNum: {
    fontFamily: fonts.monoBold,
    fontSize: 36,
    color: colors.green,
  },
  statLabel: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.inkMuted,
    marginTop: 2,
  },
  money: {
    padding: 20,
    gap: 4,
    marginTop: 12,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  alerts: {
    marginTop: 12,
    gap: 4,
  },
  alert: {
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
    color: colors.red,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  profitRow: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    gap: 2,
  },
  profitLabel: { fontFamily: fonts.body, fontSize: 13, color: colors.inkMuted },
  profitValue: { fontFamily: fonts.monoBold, fontSize: 20 },
  panel: {
    padding: 18,
    gap: 8,
    marginTop: 12,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  panelHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  panelLink: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.ochreDeep },
  panelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  panelName: { fontFamily: fonts.bodySemi, fontSize: 14, color: colors.ink },
  panelMeta: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted },
  gridBlock: {
    marginTop: 20,
    gap: 14,
  },
});
