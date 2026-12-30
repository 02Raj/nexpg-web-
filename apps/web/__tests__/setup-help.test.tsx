import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SetupHelpPanel } from '@/components/SetupHelpPanel';

const fetchMySetupHelp = jest.fn();
const requestSetupHelp = jest.fn();

jest.mock('@/api/nexpg', () => ({
  fetchMySetupHelp: () => fetchMySetupHelp(),
  requestSetupHelp: (phone: string) => requestSetupHelp(phone),
}));
jest.mock('@/lib/toast', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));

const renderPanel = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <SetupHelpPanel />
    </QueryClientProvider>,
  );

describe('SetupHelpPanel', () => {
  beforeEach(() => jest.clearAllMocks());

  it('saves the WhatsApp number and confirms', async () => {
    fetchMySetupHelp.mockResolvedValue({ phone: null, requestedAt: null });
    requestSetupHelp.mockResolvedValue(undefined);
    renderPanel();
    const button = screen.getByRole('button', { name: 'Yes, help me set up' });
    expect(button).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/Your WhatsApp number/), { target: { value: '+91 98765 43210' } });
    fireEvent.click(button);
    await waitFor(() => expect(requestSetupHelp).toHaveBeenCalledWith('9876543210'));
    expect(await screen.findByText(/We’ll message you on WhatsApp/)).toBeInTheDocument();
  });

  it('prefills a known number and remembers an earlier request', async () => {
    fetchMySetupHelp.mockResolvedValue({ phone: '9876543210', requestedAt: '2026-12-30T10:00:00Z' });
    renderPanel();
    expect(await screen.findByText(/\+91 9876543210/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Yes, help me set up' })).not.toBeInTheDocument();
  });
});
