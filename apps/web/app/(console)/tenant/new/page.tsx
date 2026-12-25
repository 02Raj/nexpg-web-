'use client';

import { addTenant, fetchOccupancy, updateEnquiry } from '@/api/nexpg';
import { BedGrid } from '@/components/BedGrid';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { Field } from '@/components/Field';
import { PageSkeleton } from '@/components/Loading';
import { inrExact, rpcMessage, todayIST } from '@/lib/format';
import { toast } from '@/lib/toast';
import { keys, queryClient } from '@/lib/query';
import { useBuilding } from '@/providers/BuildingProvider';
import { useMutation, useQuery } from '@tanstack/react-query';
import { firstBill, normalizeIndianMobile } from '@nexpg/shared/setup';
import { LayoutGrid } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import styles from '../../form-page.module.css';

export default function NewTenantPage() {
  const router = useRouter();
  const params = useSearchParams();
  const bedParam = params.get('bedId');
  const { building, isOwner } = useBuilding();
  const buildingId = building?.id ?? '';

  const occ = useQuery({
    queryKey: keys.occupancy(buildingId),
    queryFn: () => fetchOccupancy(buildingId),
    enabled: Boolean(buildingId),
  });

  const [bedId, setBedId] = useState<string | null>(bedParam);
  // Prefilled when converting an enquiry into a tenant.
  const enquiryId = params.get('enquiryId');
  const [name, setName] = useState(params.get('name') ?? '');
  const [phone, setPhone] = useState(params.get('phone') ?? '');
  const [rent, setRent] = useState(params.get('rent') ?? '');
  const [security, setSecurity] = useState('0');
  const [join, setJoin] = useState(todayIST());
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const touch = (key: string) => setTouched((prev) => ({ ...prev, [key]: true }));

  const emptyBeds = useMemo(() => (occ.data ?? []).filter((b) => b.status === 'empty'), [occ.data]);

  useEffect(() => {
    if (emptyBeds.length === 1 && !bedId) setBedId(emptyBeds[0].id);
  }, [emptyBeds, bedId]);

  const mutate = useMutation({
    mutationFn: () =>
      addTenant({
        bedId: bedId!,
        fullName: name,
        phone,
        monthlyRent: Number(rent),
        securityAmount: Number(security),
        joinDate: join,
      }),
    onSuccess: async (id) => {
      toast.success('Tenant added.');
      if (enquiryId) {
        await updateEnquiry(enquiryId, { status: 'converted', converted_tenant_id: id }).catch(() => undefined);
        await queryClient.invalidateQueries({ queryKey: keys.enquiries(buildingId) });
      }
      await queryClient.invalidateQueries({ queryKey: keys.occupancy(buildingId) });
      await queryClient.invalidateQueries({ queryKey: keys.dashboard(buildingId) });
      await queryClient.invalidateQueries({ queryKey: keys.tenants(buildingId) });
      router.replace(`/tenant/${id}`);
    },
    onError: (err) => toast.error(rpcMessage(err, 'Could not add tenant')),
  });

  const canSubmit =
    Boolean(bedId) &&
    name.trim().length >= 2 &&
    /^[6-9]\d{9}$/.test(phone) &&
    Number(rent) > 0 &&
    Number(security) >= 0 &&
    !mutate.isPending;

  const missing = !emptyBeds.some((bed) => bed.id === bedId) ? 'Choose an empty bed.'
    : name.trim().length < 2 ? 'Enter the tenant’s full name.'
    : !/^[6-9]\d{9}$/.test(phone) ? 'Enter a valid 10-digit mobile number.'
    : !Number.isFinite(Number(rent)) || Number(rent) <= 0 ? 'Enter the monthly rent.'
    : !Number.isFinite(Number(security)) || Number(security) < 0 ? 'Enter the deposit, or 0 if none.'
    : !join || join > todayIST() ? 'Choose today or an earlier joining date.' : null;

  const bill = Number(rent) > 0 && join && join <= todayIST() ? firstBill(Number(rent), join, todayIST()) : null;

  if (occ.isError) return <EmptyState icon={<LayoutGrid size={28} />} title="Could not load beds" message="Try again to choose a bed for this tenant." action={{ label: 'Retry', onClick: () => void occ.refetch() }} />;

  if (!building || occ.isLoading) return <PageSkeleton variant="default" />;

  return (
    <div className={styles.page}>
      {emptyBeds.length === 0 ? (
        <EmptyState
          icon={<LayoutGrid size={28} />}
          title={occ.data?.length ? 'All beds are occupied' : 'Add your first room'}
          message="Create a room with beds, then assign your tenant to an empty bed."
          action={{ label: 'Add room', onClick: () => router.push(`/setup/rooms?buildingId=${buildingId}&from=tenant`) }}
        />
      ) : (
        <div className={styles.card}>
          <div className={styles.form}>
            <p className="bodyMuted">Pick the empty bed, then type the tenant’s name, mobile and monthly rent.</p>
            {emptyBeds.length > 1 && !enquiryId ? (
              <p className="small">
                Adding several tenants? <Link href="/tenant/many" style={{ color: 'var(--ochre-deep)', fontWeight: 600 }}>Add them all on one page →</Link>
              </p>
            ) : null}
            <p className={styles.sectionLabel}>1. Select a bed</p>
            <BedGrid
              beds={emptyBeds}
              selectableEmpty
              selectedBedId={bedId}
              showRoomStats
              onSelect={(bed) => setBedId(bed.id)}
            />

            <p className={styles.sectionLabel}>2. Tenant details</p>
            <div className={styles.grid2}>
              <Field
                label="Full name"
                value={name}
                onChange={setName}
                placeholder="Rahul Sharma"
                hint="As written on their ID."
                error={touched.name && name.trim().length < 2 ? 'Enter the tenant’s full name.' : null}
                onBlur={() => touch('name')}
              />
              <Field
                label="Mobile number"
                value={phone}
                inputMode="tel"
                onChange={(value) => setPhone(normalizeIndianMobile(value))}
                placeholder="9876543210"
                hint="10 digits. You can paste a number with +91."
                error={touched.phone && !/^[6-9]\d{9}$/.test(phone) ? 'Enter a valid 10-digit mobile number.' : null}
                onBlur={() => touch('phone')}
              />
            </div>

            <div className={styles.grid2}>
              <Field
                label="Monthly rent (₹)"
                value={rent}
                onChange={setRent}
                type="number"
                placeholder="8000"
                hint="Rent for one month, without the deposit."
                error={touched.rent && !(Number(rent) > 0) ? 'Enter the monthly rent.' : null}
                onBlur={() => touch('rent')}
              />
              <Field
                label="Security deposit (₹)"
                value={security}
                onChange={setSecurity}
                type="number"
                hint="Enter 0 if no deposit was collected."
                error={touched.security && !(Number(security) >= 0) ? 'Enter the deposit, or 0 if none.' : null}
                onBlur={() => touch('security')}
              />
            </div>

            <Field
              label="Join date"
              value={join}
              onChange={setJoin}
              type="date"
              hint={
                bill?.partial && isOwner
                  ? `This month’s bill will be ${inrExact(bill.amount)} (${bill.days} of ${bill.daysInMonth} days). Already living here? Choose the date they actually moved in.`
                  : 'For someone already living here, choose the date they actually moved in.'
              }
              error={touched.join && (!join || join > todayIST()) ? 'Choose today or an earlier joining date.' : null}
              onBlur={() => touch('join')}
            />

            <p role="status">{missing ?? 'Ready to add. The bed, rent and deposit will appear in this tenant’s account.'}</p>
            <Button label={mutate.isPending ? 'Saving…' : 'Add tenant'} disabled={!canSubmit || Boolean(missing)} onClick={() => mutate.mutate()} />
          </div>
        </div>
      )}
    </div>
  );
}
