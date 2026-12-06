import type { Donation, Expense, FeePayment, Student } from '../types/database';

export function calculatePayableFee(monthlyFee: number, discount = 0): number {
  const safeFee = Math.max(0, Number(monthlyFee) || 0);
  const safeDiscount = Math.max(0, Number(discount) || 0);
  return Math.max(0, safeFee - safeDiscount);
}

export interface MonthlyFeeSummary {
  totalExpected: number;
  totalCollected: number;
  totalPending: number;
  paidCount: number;
  pendingCount: number;
}

export function calculateMonthlyFeeSummary(
  students: Student[],
  payments: FeePayment[],
  feeMonth: string,
): MonthlyFeeSummary {
  const activeStudents = students.filter((s) => s.is_active);
  const monthPayments = new Map<string, FeePayment>();
  for (const p of payments) {
    if (p.fee_month === feeMonth) {
      monthPayments.set(p.student_id, p);
    }
  }

  let totalExpected = 0;
  let totalCollected = 0;
  let paidCount = 0;
  let pendingCount = 0;

  for (const s of activeStudents) {
    const payable = calculatePayableFee(s.monthly_fee, s.discount);
    totalExpected += payable;
    const paid = monthPayments.get(s.id);
    if (paid) {
      totalCollected += Number(paid.amount) || 0;
      paidCount += 1;
    } else if (payable > 0) {
      pendingCount += 1;
    } else {
      // Fee-exempt (full discount) counts as no pending balance
      paidCount += 1;
    }
  }

  const totalPending = Math.max(0, totalExpected - totalCollected);
  return {
    totalExpected,
    totalCollected,
    totalPending,
    paidCount,
    pendingCount,
  };
}

export interface SegregatedDonationsSummary {
  zakatTotal: number; // Strictly isolated from general funds
  generalAndOtherTotal: number; // Sadqat + Atiyat + General
  sadqatTotal: number;
  atiyatTotal: number;
  generalTotal: number;
  grandCombinedDisplayOnly: number;
}

export function summarizeDonationsWithZakatIsolation(donations: Donation[]): SegregatedDonationsSummary {
  let zakatTotal = 0;
  let sadqatTotal = 0;
  let atiyatTotal = 0;
  let generalTotal = 0;

  for (const d of donations) {
    const amt = Number(d.amount) || 0;
    if (d.donation_type === 'zakat') zakatTotal += amt;
    else if (d.donation_type === 'sadqat') sadqatTotal += amt;
    else if (d.donation_type === 'atiyat') atiyatTotal += amt;
    else generalTotal += amt;
  }

  const generalAndOtherTotal = sadqatTotal + atiyatTotal + generalTotal;
  return {
    zakatTotal,
    generalAndOtherTotal,
    sadqatTotal,
    atiyatTotal,
    generalTotal,
    grandCombinedDisplayOnly: zakatTotal + generalAndOtherTotal,
  };
}

export interface MonthlyAccountsSummary {
  feeIncome: number;
  nonZakatDonationIncome: number;
  zakatFundIsolated: number;
  totalOperationalIncome: number;
  totalExpenses: number;
  netBalance: number;
}

export function calculateMonthlyAccountsSummary(
  payments: FeePayment[],
  donations: Donation[],
  expenses: Expense[],
  monthPrefix: string, // YYYY-MM
): MonthlyAccountsSummary {
  const feeIncome = payments
    .filter((p) => p.fee_month.startsWith(monthPrefix))
    .reduce((acc, p) => acc + (Number(p.amount) || 0), 0);

  const monthDonations = donations.filter((d) => d.donation_date.startsWith(monthPrefix));
  const { zakatTotal, generalAndOtherTotal } = summarizeDonationsWithZakatIsolation(monthDonations);

  const totalExpenses = expenses
    .filter((e) => e.expense_date.startsWith(monthPrefix))
    .reduce((acc, e) => acc + (Number(e.amount) || 0), 0);

  const totalOperationalIncome = feeIncome + generalAndOtherTotal;
  const netBalance = totalOperationalIncome - totalExpenses;

  return {
    feeIncome,
    nonZakatDonationIncome: generalAndOtherTotal,
    zakatFundIsolated: zakatTotal,
    totalOperationalIncome,
    totalExpenses,
    netBalance,
  };
}

export function formatRs(amount: number): string {
  const num = Math.round(Number(amount) || 0);
  const absFormatted = Math.abs(num).toLocaleString('en-US');
  return num < 0 ? `-Rs ${absFormatted}` : `Rs ${absFormatted}`;
}
