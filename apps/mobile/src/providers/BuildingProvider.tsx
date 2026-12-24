import { fetchBuildings } from '@/api/nexpg';
import { keys } from '@/lib/query';
import { useAuth } from '@/providers/AuthProvider';
import type { Building } from '@/types/database';
import { buildingRole, type BuildingRole } from '@nexpg/shared/operations';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

const STORAGE_KEY = 'nexpg.selectedBuildingId';

type BuildingContextValue = {
  buildings: Building[];
  building: Building | null;
  loading: boolean;
  /** The PG list could not be loaded. An empty list then does NOT mean "no PG yet". */
  loadFailed: boolean;
  retry: () => void;
  selectBuilding: (id: string) => void;
  showSwitcher: boolean;
  /** 'caretaker' when the selected PG belongs to the owner who invited this user. */
  role: BuildingRole;
  isOwner: boolean;
};

const BuildingContext = createContext<BuildingContextValue | null>(null);

export function BuildingProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const query = useQuery({
    queryKey: keys.buildings,
    queryFn: fetchBuildings,
    enabled: Boolean(user),
  });

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then(setSelectedId);
  }, []);

  const buildings = query.data ?? [];
  const building =
    buildings.find((b) => b.id === selectedId) ?? buildings[0] ?? null;

  useEffect(() => {
    if (building && building.id !== selectedId) {
      setSelectedId(building.id);
    }
  }, [building, selectedId]);

  const selectBuilding = useCallback((id: string) => {
    setSelectedId(id);
    AsyncStorage.setItem(STORAGE_KEY, id);
  }, []);

  const role = buildingRole(building, user?.id);
  // While retrying, show loading again instead of the error.
  const loading = query.isLoading || (query.isError && !query.data && query.isFetching);
  const loadFailed = query.isError && !query.data && !query.isFetching;
  const { refetch } = query;
  const retry = useCallback(() => void refetch(), [refetch]);

  const value = useMemo(
    () => ({
      buildings,
      building,
      loading,
      loadFailed,
      retry,
      selectBuilding,
      showSwitcher: buildings.length > 1,
      role,
      isOwner: role === 'owner',
    }),
    [buildings, building, loading, loadFailed, retry, selectBuilding, role],
  );

  return <BuildingContext.Provider value={value}>{children}</BuildingContext.Provider>;
}

export function useBuilding() {
  const ctx = useContext(BuildingContext);
  if (!ctx) throw new Error('useBuilding must be used inside BuildingProvider');
  return ctx;
}
