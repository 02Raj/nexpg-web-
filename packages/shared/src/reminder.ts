/** Prepare a reminder for the owner to review and send in WhatsApp. */
export function rentReminderUrl(input: {
  phone: string;
  tenantName: string;
  amount: number;
  period: string;
  buildingName: string;
  /** Public pay page for this bill (opens the tenant's UPI app). Only set when the PG has a UPI ID. */
  payUrl?: string | null;
  /** The PG's UPI ID, shown so tenants can also pay by copying it. */
  upiId?: string | null;
}): string | null {
  const digits = input.phone.replace(/\D/g, '');
  const recipient = digits.length === 10 ? `91${digits}` : digits;
  if (recipient.length !== 12 || !recipient.startsWith('91')) return null;
  const month = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' })
    .format(new Date(`${input.period}T00:00:00+05:30`));
  const amount = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(input.amount);
  const head = `Hi ${input.tenantName}, this is a reminder that your ${month} rent of ${amount} for ${input.buildingName} is pending.`;
  let message: string;
  if (input.payUrl || input.upiId) {
    const lines = [head];
    if (input.payUrl) lines.push(`Pay by UPI here: ${input.payUrl}`);
    if (input.upiId) lines.push(`UPI ID: ${input.upiId}`);
    lines.push('Please share the payment screenshot once done. Thank you.');
    message = lines.join('\n');
  } else {
    message = `${head} Please pay using your usual method and confirm with us. Thank you.`;
  }
  return `https://wa.me/${recipient}?text=${encodeURIComponent(message)}`;
}
