import { fetchMyFeedback } from '@/api/feedback';
import { unseenReplies } from '@nexpg/shared/feedback';
import { addRoomWithBeds, fetchRefundDue, updateBillingDate, updateBuildingUpi } from '@/api/nexpg';
import { normaliseUpiId } from '@nexpg/shared/money-docs';
import { describeLateFee, lateFeeRulesOf } from '@nexpg/shared/operations';
import { Button } from '@/components/Button';
import { ErrorText } from '@/components/ErrorText';
import { Field } from '@/components/Field';
import { Screen } from '@/components/Screen';
import { inr, rpcMessage } from '@/lib/format';
import { keys, queryClient } from '@/lib/query';
import { useAuth } from '@/providers/AuthProvider';
import { useBuilding } from '@/providers/BuildingProvider';
import { colors, radius } from '@/theme/tokens';
import { fonts } from '@/theme/fonts';
import { type } from '@/theme/type';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

export default function MoreScreen() {
  const router = useRouter();
  const { signOut, user } = useAuth();
  const { building, isOwner } = useBuilding();
  const [billing, setBilling] = useState(String(building?.billing_date ?? 5));
  const [roomName, setRoomName] = useState('');
  const [beds, setBeds] = useState('2');
  const [msg, setMsg] = useState<string | null>(null);
  const [upi, setUpi] = useState(building?.upi_id ?? '');
  const [payee, setPayee] = useState(building?.upi_payee_name ?? '');
  useEffect(() => {
    setUpi(building?.upi_id ?? '');
    setPayee(building?.upi_payee_name ?? '');
  }, [building?.id, building?.upi_id, building?.upi_payee_name]);
  const upiClean = upi.trim() ? normaliseUpiId(upi) : null;
  const upiInvalid = upi.trim() !== '' && !upiClean;

  const myFeedback = useQuery({ queryKey: ['my-feedback'], queryFn: fetchMyFeedback });
  const replies = unseenReplies(myFeedback.data ?? []);
  const feedbackLabel = replies > 0 ? `Feedback · ${replies} new repl${replies === 1 ? 'y' : 'ies'}` : 'Send feedback';

  const refunds = useQuery({
    queryKey: ['refunds', building?.id],
    queryFn: () => fetchRefundDue(building!.id),
    enabled: Boolean(building?.id) && isOwner,
  });

  const saveBilling = useMutation({
    mutationFn: () => updateBillingDate(building!.id, Number(billing)),
    onSuccess: () => {
      setMsg('Billing date saved. Bills auto-create on this day (IST).');
      queryClient.invalidateQueries({ queryKey: keys.buildings });
    },
  });

  const addRoom = useMutation({
    mutationFn: () => addRoomWithBeds(building!.id, roomName, Number(beds)),
    onSuccess: () => {
      setRoomName('');
      setMsg('Room added.');
      queryClient.invalidateQueries({ queryKey: keys.occupancy(building!.id) });
      queryClient.invalidateQueries({ queryKey: keys.dashboard(building!.id) });
    },
  });

  const saveUpi = useMutation({
    mutationFn: () => updateBuildingUpi(building!.id, upiClean, upiClean ? payee.trim().slice(0, 80) || null : null),
    onSuccess: () => {
      setMsg(upiClean ? 'UPI saved. Rent reminders now include a pay link.' : 'UPI removed from reminders.');
      queryClient.invalidateQueries({ queryKey: keys.buildings });
    },
  });

  if (!building) return null;

  if (!isOwner) {
    return (
      <Screen scroll>
        <View style={{ paddingTop: 16, marginBottom: 20 }}>
          <Text style={type.kicker}>Caretaker</Text>
          <Text style={type.display}>{building.name}</Text>
          <Text style={[type.small, { marginTop: 6 }]}>{user?.email}</Text>
        </View>
        <Text style={[type.bodyMuted, { marginBottom: 14 }]}>
          You can check tenants in and out from the Beds tab, and handle maintenance requests and guest stays here.
        </Text>
        <View style={{ gap: 10 }}>
          <Button label="Enquiries & visits" variant="secondary" onPress={() => router.push('/(app)/enquiries')} />
          <Button label="Maintenance requests" variant="secondary" onPress={() => router.push('/(app)/tickets')} />
          <Button label="Guest & short stays" variant="secondary" onPress={() => router.push('/(app)/guests')} />
          <Button label={feedbackLabel} variant="secondary" onPress={() => router.push('/(app)/feedback')} />
        </View>
        <View style={styles.hr} />
        <Button label="Sign out" variant="ghost" onPress={() => signOut()} />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <View style={{ paddingTop: 16, marginBottom: 20 }}>
        <Text style={type.kicker}>Settings</Text>
        <Text style={type.display}>House rules.</Text>
        <Text style={[type.small, { marginTop: 6 }]}>{user?.email}</Text>
      </View>

      <Text style={type.section}>Leads, money & team</Text>
      <View style={{ gap: 10, marginTop: 10 }}>
        <Button label="Enquiries & visits" variant="secondary" onPress={() => router.push('/(app)/enquiries')} />
        <Button label="Expenses & monthly profit" variant="secondary" onPress={() => router.push('/(app)/expenses')} />
        <Button label="Staff & salary" variant="secondary" onPress={() => router.push('/(app)/staff')} />
        <Button
          label={`Late fee · ${describeLateFee(lateFeeRulesOf(building), building.billing_date) === 'Off' ? 'Off' : 'On'}`}
          variant="secondary"
          onPress={() => router.push('/(app)/late-fees')}
        />
        <Button label="Caretaker logins" variant="secondary" onPress={() => router.push('/(app)/team')} />
      </View>

      <View style={styles.hr} />

      <Text style={type.section}>Billing date</Text>
      <Text style={[type.bodyMuted, { marginVertical: 8 }]}>
        On this day each month, rent invoices are generated for all active tenants. Security deposits are tracked separately.
      </Text>
      <Field
        label="Day of month (1–28)"
        keyboardType="number-pad"
        value={billing}
        onChangeText={setBilling}
      />
      <Button
        label="Save billing date"
        variant="ghost"
        onPress={() => saveBilling.mutate()}
        disabled={saveBilling.isPending}
        style={{ marginTop: 10 }}
      />

      <View style={styles.hr} />

      <Text style={type.section}>Rent by UPI</Text>
      <Text style={[type.bodyMuted, { marginVertical: 8 }]}>
        Add the UPI ID tenants should pay. WhatsApp rent reminders then carry a link that opens their UPI app with the amount filled in.
      </Text>
      <Field
        label="UPI ID"
        value={upi}
        onChangeText={setUpi}
        placeholder="yourname@okaxis"
        autoCapitalize="none"
        autoCorrect={false}
        hint={upiInvalid ? 'Enter a UPI ID like name@bank' : undefined}
      />
      <View style={{ height: 10 }} />
      <Field label="Name tenants see (optional)" value={payee} onChangeText={setPayee} placeholder={building.name} maxLength={80} />
      <Button
        label={saveUpi.isPending ? 'Saving…' : 'Save UPI'}
        variant="ghost"
        onPress={() => saveUpi.mutate()}
        disabled={upiInvalid || saveUpi.isPending}
        style={{ marginTop: 10 }}
      />

      <View style={styles.hr} />

      <Text style={type.section}>Add a room</Text>
      <View style={{ height: 10 }} />
      <Field label="Room name" value={roomName} onChangeText={setRoomName} placeholder="101" hint="Use the name on the door, for example 101 or G-01." />
      <View style={{ height: 10 }} />
      <Field label="Beds in this room" keyboardType="number-pad" value={beds} onChangeText={setBeds} hint="How many people share this room. 1 to 8." />
      <Button
        label={addRoom.isPending ? 'Adding…' : 'Add room'}
        onPress={() => addRoom.mutate()}
        disabled={!roomName || addRoom.isPending}
        style={{ marginTop: 12 }}
      />

      <View style={styles.hr} />

      <Text style={type.section}>Security refund due</Text>
      <Text style={[type.bodyMuted, { marginVertical: 8 }]}>Shown after a tenant vacates. Tap Settle to add any deductions and send the settlement slip.</Text>
      {(refunds.data ?? []).length === 0 ? (
        <Text style={type.small}>No refunds pending.</Text>
      ) : (
        (refunds.data ?? []).map((d) => (
          <View key={d.id} style={styles.refund}>
            <View>
              <Text style={styles.rName}>{d.tenant_name}</Text>
              <Text style={styles.rAmt}>{inr(d.amount)}</Text>
            </View>
            <Pressable onPress={() => router.push(`/(app)/tenant/${d.tenant_id}`)} style={styles.refundBtn}>
              <Text style={styles.refundBtnText}>Settle</Text>
            </Pressable>
          </View>
        ))
      )}

      <View style={styles.hr} />

      <Text style={type.section}>Operations</Text>
      <Text style={[type.bodyMuted, { marginVertical: 8 }]}>Tickets, guest stays and broadcast notices stay synced with your owner console.</Text>
      <View style={{ gap: 10 }}>
        <Button label="Maintenance requests" variant="secondary" onPress={() => router.push('/(app)/tickets')} />
        <Button label="Guest & short stays" variant="secondary" onPress={() => router.push('/(app)/guests')} />
        <Button label="Broadcast notices (WhatsApp)" variant="secondary" onPress={() => router.push('/(app)/notices')} />
      </View>

      <View style={styles.hr} />

      <Text style={type.section}>Feedback</Text>
      <Text style={[type.bodyMuted, { marginVertical: 8 }]}>
        Bug, feature idea, or something feels hectic — we read every note.
      </Text>
      <Button label={feedbackLabel} variant="secondary" onPress={() => router.push('/(app)/feedback')} />

      <View style={styles.hr} />
      <Button label="Add another PG" variant="secondary" onPress={() => router.push('/(app)/setup/building')} />
      <View style={{ height: 12 }} />
      <Button label="Sign out" variant="ghost" onPress={() => signOut()} />
      <View style={{ height: 12 }} />
      <ErrorText
        message={
          saveBilling.error || addRoom.error || saveUpi.error
            ? rpcMessage(saveBilling.error || addRoom.error || saveUpi.error)
            : msg
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hr: {
    height: 1,
    backgroundColor: colors.line,
    marginVertical: 24,
  },
  refund: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  rName: {
    fontFamily: fonts.bodySemi,
    color: colors.ink,
  },
  rAmt: {
    fontFamily: fonts.mono,
    color: colors.red,
    marginTop: 2,
  },
  refundBtn: {
    backgroundColor: colors.ochreSoft,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: radius.sm,
  },
  refundBtnText: {
    fontFamily: fonts.bodyMedium,
    color: colors.ochreDeep,
    fontSize: 12,
  },
});
