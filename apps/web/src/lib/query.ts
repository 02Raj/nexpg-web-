import { MutationCache, QueryCache, QueryClient, keepPreviousData } from '@tanstack/react-query';

function reportQueryIssue(error: unknown) {
  if (typeof window === 'undefined') return;
  void import('@/lib/issue-log').then((mod) => mod.reportIssueFromUnknown(error)).catch(() => {});
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: reportQueryIssue }),
  mutationCache: new MutationCache({ onError: reportQueryIssue }),
  defaultOptions: {
    queries: {
      staleTime: 2 * 60_000,
      gcTime: 15 * 60_000,
      retry: 1,
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
      refetchIntervalInBackground: false,
      networkMode: 'offlineFirst',
      placeholderData: keepPreviousData,
    },
    mutations: {
      retry: 0,
      networkMode: 'offlineFirst',
    },
  },
});
export const keys = {
  buildings: ['buildings'] as const,
  dashboard: (buildingId: string) => ['dashboard', buildingId] as const,
  occupancy: (buildingId: string) => ['occupancy', buildingId] as const,
  invoices: (buildingId: string, period: string) => ['invoices', buildingId, period] as const,
  tenant: (tenantId: string) => ['tenant', tenantId] as const,
  tenants: (buildingId: string) => ['tenants', buildingId] as const,
  reports: (buildingId: string) => ['reports', buildingId] as const,
  tickets: (buildingId: string) => ['tickets', buildingId] as const,
  guests: (buildingId: string) => ['guests', buildingId] as const,
  expenses: (buildingId: string, month: string) => ['expenses', buildingId, month] as const,
  profit: (buildingId: string) => ['profit', buildingId] as const,
  staff: (buildingId: string) => ['staff', buildingId] as const,
  enquiries: (buildingId: string) => ['enquiries', buildingId] as const,
  staffMembers: (buildingId: string) => ['staff-members', buildingId] as const,
  salaries: (buildingId: string, month: string) => ['salaries', buildingId, month] as const,
  tenantDocs: (tenantId: string) => ['tenant-docs', tenantId] as const,
  olderUnpaid: (buildingId: string) => ['older-unpaid', buildingId] as const,
  apkRequest: ['apk-request'] as const,
  apkRequestsAdmin: ['apk-requests-admin'] as const,
  contactInquiries: ['contact-inquiries'] as const,
  userFeedback: ['user-feedback'] as const,
  myFeedback: ['my-feedback'] as const,
  platformDashboard: ['platform-dashboard'] as const,
  platformActivity: ['platform-activity'] as const,
  platformMarketing: ['platform-marketing'] as const,
  platformOwners: ['platform-owners'] as const,
  platformIssues: ['platform-issues'] as const,
  platformIssueTimeline: (userKey: string) => ['platform-issue-timeline', userKey] as const,
  ownerProfile: ['owner-profile'] as const,
};
