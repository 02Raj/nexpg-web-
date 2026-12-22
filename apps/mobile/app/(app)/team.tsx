import { fetchStaff, inviteCaretaker, removeCaretaker } from '@/api/nexpg';
import { Button } from '@/components/Button';
import { ErrorText } from '@/components/ErrorText';
import { Field } from '@/components/Field';
import { Screen } from '@/components/Screen';
import { rpcMessage } from '@/lib/format';
import { keys, queryClient } from '@/lib/query';
import { useAuth } from '@/providers/AuthProvider';
import { useBuilding } from '@/providers/BuildingProvider';
import { colors, radius } from '@/theme/tokens';
import { fonts } from '@/theme/fonts';
import { type } from '@/theme/type';
import type { BuildingStaff } from '@/types/database';
import { caretakerInviteMessage, caretakerInviteWhatsAppUrl, isValidEmail } from '@nexpg/shared/operations';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, Pressable, Share, StyleSheet, Text, View } from 'react-native';

export default function TeamScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { building } = useBuilding();
  const buildingId = building?.id ?? '';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [tried, setTried] = useState(false);
  const [justAdded, setJustAdded] = useState<BuildingStaff | null>(null);

  const staff = useQuery({
    queryKey: keys.staff(buildingId),
    queryFn: () => fetchStaff(buildingId),
    enabled: Boolean(buildingId),
  });

  const formError =
    name.trim().length < 2
      ? 'Enter their name.'
      : !isValidEmail(email)
        ? 'Enter the email they will sign in with.'
        : email.trim().toLowerCase() === user?.email?.toLowerCase()
          ? 'That is your own email.'
          : phone && !/^[6-9]\d{9}$/.test(phone)
            ? 'Enter a 10-digit mobile starting with 6–9 or leave it empty.'
            : null;

  const add = useMutation({
    mutationFn: () => inviteCaretaker({ buildingId, email, fullName: name, phone }),
    onSuccess: async (row) => {
      setJustAdded(row);
      setName('');
      setEmail('');
      setPhone('');
      setTried(false);
      await queryClient.invalidateQueries({ queryKey: keys.staff(buildingId) });
    },
  });

  const remove = useMutation({
    mutationFn: (id: string) => removeCaretaker(id),
    onSuccess: async () => {
      setJustAdded(null);
      await queryClient.invalidateQueries({ queryKey: keys.staff(buildingId) });
    },
  });

  if (!building) return null;

  const inviteFor = (s: BuildingStaff) =>
    caretakerInviteMessage({ buildingName: building.name, email: s.email, caretakerName: s.full_name });

  const sendInvite = (s: BuildingStaff) => {
    const message = inviteFor(s);
    if (s.phone) void Linking.openURL(caretakerInviteWhatsAppUrl(message, s.phone));
    else void Share.share({ message });
  };

  const rows = staff.data ?? [];

  return (
    <Screen scroll>
      <Pressable onPress={() => router.back()} hitSlop={10}>
        <Text style={styles.back}>Back</Text>
      </Pressable>
      <Text style={type.kicker}>Caretaker logins</Text>
      <Text style={[type.title, { marginTop: 4 }]}>Let your caretaker run the day-to-day.</Text>
      <Text style={[type.bodyMuted, { marginTop: 6 }]}>
        They can check tenants in and out, see empty beds and update maintenance. They never see rent, payments or expenses.
      </Text>

      {justAdded ? (
        <View style={styles.next}>
          <Text style={styles.nextTitle}>Last step: send them the login details</Text>
          <Text style={styles.nextBody}>
            {justAdded.full_name || 'They'} sign in with {justAdded.email} (Google or email). Nothing else to set up.
          </Text>
          <Button label={justAdded.phone ? 'Send on WhatsApp' : 'Share login steps'} variant="success" onPress={() => sendInvite(justAdded)} />
        </View>
      ) : null}

      <Text style={[type.section, { marginTop: 22, marginBottom: 10 }]}>Add a caretaker</Text>
      <View style={{ gap: 10 }}>
        <Field label="Name" value={name} onChangeText={setName} placeholder="Ravi Kumar" />
        <Field
          label="Email they will sign in with"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          placeholder="ravi@gmail.com"
        />
        <Field
          label="WhatsApp number (optional)"
          value={phone}
          onChangeText={(v) => setPhone(v.replace(/\D/g, '').slice(0, 10))}
          keyboardType="number-pad"
          placeholder="10-digit number"
        />
        <Button
          label={add.isPending ? 'Adding…' : 'Give caretaker access'}
          disabled={add.isPending}
          onPress={() => {
            setTried(true);
            if (!formError) add.mutate();
          }}
        />
        <ErrorText message={tried && formError ? formError : add.error || remove.error ? rpcMessage(add.error || remove.error) : null} />
      </View>

      <Text style={[type.section, { marginTop: 24, marginBottom: 8 }]}>Caretakers for {building.name}</Text>
      {rows.length === 0 ? (
        <Text style={type.bodyMuted}>No caretakers yet.</Text>
      ) : (
        rows.map((s) => (
          <View key={s.id} style={styles.row}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{(s.full_name || s.email).slice(0, 1).toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>{s.full_name || s.email}</Text>
              <Text style={styles.rowMeta} numberOfLines={1}>
                {s.email}
                {s.phone ? ` · ${s.phone}` : ''}
              </Text>
            </View>
            <Pressable onPress={() => sendInvite(s)} style={styles.smallBtn} hitSlop={6}>
              <Text style={[styles.smallBtnText, { color: colors.green }]}>Invite</Text>
            </Pressable>
            <Pressable
              hitSlop={6}
              style={styles.smallBtn}
              onPress={() =>
                Alert.alert('Remove caretaker?', `${s.full_name || s.email} loses access to ${building.name} immediately.`, [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Remove', style: 'destructive', onPress: () => remove.mutate(s.id) },
                ])
              }
            >
              <Text style={[styles.smallBtnText, { color: colors.red }]}>Remove</Text>
            </Pressable>
          </View>
        ))
      )}
      <View style={{ height: 32 }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: { fontFamily: fonts.bodyMedium, color: colors.ochreDeep, paddingVertical: 12 },
  next: {
    marginTop: 18,
    padding: 16,
    gap: 8,
    borderRadius: 16,
    backgroundColor: colors.greenSoft,
  },
  nextTitle: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.ink },
  nextBody: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: colors.inkMuted },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.paperDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontFamily: fonts.bodySemi, color: colors.ink },
  rowTitle: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.ink },
  rowMeta: { fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted, marginTop: 2 },
  smallBtn: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  smallBtnText: { fontFamily: fonts.bodyMedium, fontSize: 12 },
});
