import { addTenant, fetchOccupancy, updateEnquiry } from '@/api/nexpg';
import { BedGrid } from '@/components/BedGrid';
import { Button } from '@/components/Button';
import { ErrorText } from '@/components/ErrorText';
import { Field } from '@/components/Field';
import { LoadingState } from '@/components/LoadingState';
import { Screen } from '@/components/Screen';
import { inrExact, rpcMessage, todayIST } from '@/lib/format';
import { keys, queryClient } from '@/lib/query';
import { useBuilding } from '@/providers/BuildingProvider';
import { colors } from '@/theme/tokens';
import { type } from '@/theme/type';
import { firstBill, normalizeIndianMobile } from '@nexpg/shared/setup';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

function toISODate(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function AddTenantScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ bedId?: string; name?: string; phone?: string; rent?: string; enquiryId?: string }>();
  const bedParam = params.bedId;
  const enquiryId = params.enquiryId;
  const { building, isOwner } = useBuilding();
  const buildingId = building?.id ?? '';

  const occ = useQuery({
    queryKey: keys.occupancy(buildingId),
    queryFn: () => fetchOccupancy(buildingId),
    enabled: Boolean(buildingId),
  });

  const [bedId, setBedId] = useState<string | null>(bedParam ?? null);
  // Prefilled when converting an enquiry into a tenant.
  const [name, setName] = useState(params.name ?? '');
  const [phone, setPhone] = useState(params.phone ?? '');
  const [rent, setRent] = useState(params.rent ?? '');
  const [security, setSecurity] = useState('0');
  const [join, setJoin] = useState(todayIST());
  const [showDate, setShowDate] = useState(false);
  const [savedName, setSavedName] = useState<string | null>(null);

  const emptyBeds = useMemo(
    () => (occ.data ?? []).filter((b) => b.status === 'empty'),
    [occ.data],
  );

  useEffect(() => {
    if (emptyBeds.length === 1 && !bedId) {
      setBedId(emptyBeds[0].id);
    }
  }, [emptyBeds, bedId]);

  const mutate = useMutation({
    mutationFn: (_addAnother: boolean) =>
      addTenant({
        bedId: bedId!,
        fullName: name,
        phone,
        monthlyRent: Number(rent),
        securityAmount: Number(security),
        joinDate: join,
      }),
    onSuccess: async (id, addAnother) => {
      if (enquiryId) {
        await updateEnquiry(enquiryId, { status: 'converted', converted_tenant_id: id }).catch(() => undefined);
        await queryClient.invalidateQueries({ queryKey: keys.enquiries(buildingId) });
      }
      await queryClient.invalidateQueries({ queryKey: keys.occupancy(buildingId) });
      await queryClient.invalidateQueries({ queryKey: keys.dashboard(buildingId) });
      await queryClient.invalidateQueries({ queryKey: keys.buildings });
      await queryClient.invalidateQueries({ queryKey: keys.tenants(buildingId) });
      if (addAnother) {
        // Rent, deposit and date stay: they are usually the same for the next bed.
        setSavedName(name.trim());
        setBedId(null);
        setName('');
        setPhone('');
        return;
      }
      router.replace(`/(app)/tenant/${id}`);
    },
  });

  const canSubmit =
    Boolean(bedId) &&
    name.trim().length >= 2 &&
    /^[6-9]\d{9}$/.test(phone) &&
    Number(rent) > 0 &&
    Number(security) >= 0 &&
    !mutate.isPending;

  const disabledReason = !bedId
    ? emptyBeds.length === 0
      ? 'Add at least one room with beds before adding a tenant.'
      : 'Select an empty bed above.'
    : name.trim().length < 2
      ? 'Enter the tenant’s full name.'
      : !/^[6-9]\d{9}$/.test(phone)
        ? 'Enter a valid 10-digit mobile number.'
        : !rent || Number(rent) <= 0
          ? 'Enter monthly rent greater than zero.'
          : security === '' || Number(security) < 0
            ? 'Enter the security deposit amount.'
            : null;

  const bill = Number(rent) > 0 ? firstBill(Number(rent), join, todayIST()) : null;

  if (occ.isError) return <Screen><ErrorText message="Could not load beds." /><Button label="Retry" onPress={() => void occ.refetch()} /></Screen>;

  if (!building || occ.isLoading) return <LoadingState />;

  return (
    <Screen scroll>
      <Pressable onPress={() => router.back()} style={{ paddingTop: 8, paddingBottom: 12 }}>
        <Text style={[type.small, { color: colors.ochreDeep }]}>Back</Text>
      </Pressable>
      <Text style={type.kicker}>Rent track</Text>
      <Text style={[type.display, { marginBottom: 8 }]}>Add tenant</Text>
      <Text style={[type.bodyMuted, { marginBottom: 18 }]}>
        The bed will be marked occupied. Security stays Held — rent is billed separately.
      </Text>

      <Text style={[type.section, { marginBottom: 12 }]}>Empty bed</Text>
      {emptyBeds.length === 0 ? (
        <View style={{ gap: 12, marginBottom: 8 }}>
          <Text style={type.bodyMuted}>
            No beds yet. A tenant must be assigned to a bed — add a room first.
          </Text>
          <Button
            label="Add room"
            variant="secondary"
            onPress={() => router.push('/(app)/setup/rooms')}
          />
        </View>
      ) : (
        <BedGrid
          beds={emptyBeds}
          selectableEmpty
          selectedBedId={bedId}
          onSelect={(b) => setBedId(b.id)}
        />
      )}

      <View style={{ height: 22 }} />
      <Field label="Full name" value={name} onChangeText={setName} placeholder="Aman Verma" hint="As written on their ID." />
      <View style={{ height: 12 }} />
      <Field
        label="Phone"
        keyboardType="phone-pad"
        value={phone}
        onChangeText={(value) => setPhone(normalizeIndianMobile(value))}
        placeholder="98XXXXXXXX"
        hint="10 digits. You can paste a number with +91."
      />
      <View style={{ height: 12 }} />
      <Field
        label="Monthly rent (₹)"
        keyboardType="number-pad"
        value={rent}
        onChangeText={setRent}
        placeholder="8000"
        hint="Rent for one month, without the deposit."
      />
      <View style={{ height: 12 }} />
      <Field
        label="Security amount (₹)"
        keyboardType="number-pad"
        value={security}
        onChangeText={setSecurity}
        hint="Amount agreed with the tenant. Never included on rent invoices."
        placeholder="8000"
      />
      <View style={{ height: 12 }} />
      <Text style={styles.dateLabel}>Join date</Text>
      <Pressable onPress={() => setShowDate(true)} style={styles.dateBtn}>
        <Text style={type.body}>{join}</Text>
      </Pressable>
      {showDate ? (
        <DateTimePicker
          value={new Date(`${join}T00:00:00`)}
          mode="date"
          maximumDate={new Date()}
          onChange={(_, date) => {
            if (Platform.OS !== 'ios') setShowDate(false);
            if (date) setJoin(toISODate(date));
          }}
        />
      ) : null}

      <Text style={[type.small, { marginTop: 6 }]}>
        {bill?.partial && isOwner
          ? `This month’s bill will be ${inrExact(bill.amount)} (${bill.days} of ${bill.daysInMonth} days). Already living here? Choose the date they actually moved in.`
          : 'For someone already living here, choose the date they actually moved in.'}
      </Text>

      <View style={{ height: 20 }} />
      {savedName ? (
        <Text style={[type.small, { marginBottom: 10, color: colors.green }]}>{savedName} added. Fill in the next tenant.</Text>
      ) : null}
      <ErrorText message={mutate.error ? rpcMessage(mutate.error) : null} />
      {!canSubmit && disabledReason ? (
        <Text style={[type.small, { marginBottom: 10, color: colors.ochreDeep }]}>{disabledReason}</Text>
      ) : null}
      <Button
        label={mutate.isPending ? 'Saving…' : 'Add tenant'}
        onPress={() => mutate.mutate(false)}
        disabled={!canSubmit}
      />
      {emptyBeds.length > 1 && !enquiryId ? (
        <>
          <View style={{ height: 12 }} />
          <Button label="Save and add another" variant="secondary" onPress={() => mutate.mutate(true)} disabled={!canSubmit} />
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  dateLabel: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    color: colors.inkMuted,
    marginBottom: 6,
  },
  dateBtn: {
    minHeight: 52,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
});
