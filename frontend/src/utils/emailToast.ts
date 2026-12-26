import type { EmailDelivery } from '../types';

type Show = (message: string, tone?: 'success' | 'error' | 'info') => void;

/** Tells the user what really happened to the confirmation e-mail. */
export function announceEmail(show: Show, e: EmailDelivery | undefined, what: string) {
  if (!e) return;
  if (e.sent) show(`${what} e-mailed to ${e.to}`, 'success');
  else if (e.reason === 'not-configured') show(`E-mail isn’t set up on this server yet. Your ${what.toLowerCase()} are in your Mailbox.`, 'info');
  else show(`We couldn’t e-mail ${e.to}. Your ${what.toLowerCase()} are in your Mailbox.`, 'error');
}
