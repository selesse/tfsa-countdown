// Logic for script/sync-questrade, which copies Questrade TFSA deposits into
// this dashboard. Kept apart from the script so it can be tested without
// Docker or a server.

export interface QuestradeDeposit {
  id: number;
  tradeDate: string; // YYYY-MM-DD
  description: string | null;
  amount: number;
  currency: string;
}

export interface NewContribution {
  amount: number;
  date: string;
  note: string;
}

const MARKER = /^questrade:(\d+)$/;

export function markerFor(activityId: number): string {
  return `questrade:${activityId}`;
}

// Questrade books a late-processed contribution on the day it processed it,
// with the day it counts from only in the description: "AS OF 03/01/21 CON …".
export function contributionDate(deposit: QuestradeDeposit): string {
  const match = deposit.description?.match(/^AS OF (\d\d)\/(\d\d)\/(\d\d)\b/);
  return match ? `20${match[3]}-${match[1]}-${match[2]}` : deposit.tradeDate;
}

// Activity ids already sent, read back from the notes of existing rows.
export function sentIds(notes: (string | null)[]): Set<number> {
  const ids = new Set<number>();
  for (const note of notes) {
    const match = note?.match(MARKER);
    if (match) ids.add(Number(match[1]));
  }
  return ids;
}

export function pendingContributions(
  deposits: QuestradeDeposit[],
  existingNotes: (string | null)[],
  since: string,
  warn: (message: string) => void = () => {},
): NewContribution[] {
  const sent = sentIds(existingNotes);
  const pending: NewContribution[] = [];

  for (const deposit of [...deposits].sort((a, b) => a.id - b.id)) {
    const date = contributionDate(deposit);
    if (date < since || sent.has(deposit.id)) continue;
    // Only dollars are known here; better to miss a deposit than record it at
    // the wrong value.
    if (deposit.currency !== "CAD") {
      warn(`skipped ${deposit.currency} deposit ${deposit.id}`);
      continue;
    }
    pending.push({ amount: deposit.amount, date, note: markerFor(deposit.id) });
  }
  return pending;
}
