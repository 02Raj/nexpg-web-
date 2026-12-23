'use client';

import { EmptyState } from '@/components/EmptyState';
import { useBuilding } from '@/providers/BuildingProvider';
import { AlertCircle, Building2 } from 'lucide-react';
import { useRouter } from 'next/navigation';

export function NoBuilding() {
  const router = useRouter();
  const { loadFailed, retry } = useBuilding();
  if (loadFailed) {
    return (
      <EmptyState
        icon={<AlertCircle size={28} />}
        title="Could not load your PG"
        message="Your data is safe. Check your internet connection and try again."
        action={{ label: 'Try again', onClick: retry }}
      />
    );
  }
  return (
    <EmptyState
      icon={<Building2 size={28} />}
      title="Add your first PG"
      message="Set up your property with state, city and rooms. Then run it from the web console or the Android app."
      action={{ label: 'Add PG property', onClick: () => router.push('/setup/building') }}
    />
  );
}
