import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';

function reportQueryIssue(error: unknown) {
  void import('@/lib/issue-log').then((mod) => mod.reportIssueFromUnknown(error)).catch(() => {});
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: reportQueryIssue }),
  mutationCache: new MutationCache({ onError: reportQueryIssue }),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

export const keys = {
  buildings: ['buildings'] as const,
  occupancy: (buildingId: string) => ['occupancy', buildingId] as const,
  dashboard: (buildingId: string) => ['dashboard', buildingId] as const,
  invoices: (buildingId: string, period: string) =>
    ['invoices', buildingId, period] as const,
  tenant: (id: string) => ['tenant', id] as const,
  emptyBeds: (buildingId: string) => ['empty-beds', buildingId] as const,
  tickets: (buildingId: string) => ['tickets', buildingId] as const,
  guests: (buildingId: string) => ['guests', buildingId] as const,
  tenants: (buildingId: string) => ['tenants', buildingId] as const,
  expenses: (buildingId: string, month: string) => ['expenses', buildingId, month] as const,
  profit: (buildingId: string) => ['profit', buildingId] as const,
  staff: (buildingId: string) => ['staff', buildingId] as const,
  enquiries: (buildingId: string) => ['enquiries', buildingId] as const,
  staffMembers: (buildingId: string) => ['staff-members', buildingId] as const,
  salaries: (buildingId: string, month: string) => ['salaries', buildingId, month] as const,
  tenantDocs: (tenantId: string) => ['tenant-docs', tenantId] as const,
};
