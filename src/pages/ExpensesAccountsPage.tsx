import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMadrasaData, useInvalidateMadrasa } from '../hooks/useMadrasaData';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { madrasaApi } from '../services/api';
import { PageHeader } from '../components/ui/PageHeader';
import { LoadingState } from '../components/ui/LoadingState';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { StatusChip } from '../components/ui/StatusChip';
import { calculateMonthlyAccountsSummary, formatRs } from '../utils/finance';
import { formatMonthLabel, formatReadableDate, getLocalDateString, getLocalMonthStart } from '../utils/date';
import type { ExpenseCategory } from '../types/database';

const CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  tankhwah: 'Tankhwah (Asatiza & Staff)',
  khana: 'Khana (Langar)',
  utilities: 'Bijli / Gas',
  imarat: 'Imarat (Marammat)',
  kitaben: 'Kitaben',
  digar: 'Digar',
};

export function ExpensesAccountsPage() {
  const { data, isLoading } = useMadrasaData();
  const { user } = useAuth();
  const invalidate = useInvalidateMadrasa();
  const { showToast } = useToast();

  const currentMonthStart = getLocalMonthStart();
  const [selectedMonth, setSelectedMonth] = useState(currentMonthStart.slice(0, 7));
  const [categoryFilter, setCategoryFilter] = useState<'all' | ExpenseCategory>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [category, setCategory] = useState<ExpenseCategory>('tankhwah');
  const [amount, setAmount] = useState('');
  const [expenseDate, setExpenseDate] = useState(getLocalDateString());
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const accounts = useMemo(
    () =>
      calculateMonthlyAccountsSummary(
        data?.fee_payments || [],
        data?.donations || [],
        data?.expenses || [],
        selectedMonth,
      ),
    [data?.fee_payments, data?.donations, data?.expenses, selectedMonth],
  );

  const monthExpenses = useMemo(() => {
    if (!data) return [];
    return data.expenses
      .filter((e) => {
        const matchMonth = e.expense_date.startsWith(selectedMonth);
        const matchCat = categoryFilter === 'all' || e.category === categoryFilter;
        return matchMonth && matchCat;
      })
      .sort((a, b) => b.expense_date.localeCompare(a.expense_date));
  }, [data, selectedMonth, categoryFilter]);

  const categoryTotals = useMemo(() => {
    const map: Record<ExpenseCategory, number> = {
      tankhwah: 0,
      khana: 0,
      utilities: 0,
      imarat: 0,
      kitaben: 0,
      digar: 0,
    };
    for (const e of data?.expenses || []) {
      if (e.expense_date.startsWith(selectedMonth)) {
        map[e.category] = (map[e.category] || 0) + (Number(e.amount) || 0);
      }
    }
    return map;
  }, [data?.expenses, selectedMonth]);

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (Number.isNaN(num) || num <= 0) {
      showToast('Durust raqam darj karein.', 'error');
      return;
    }
    setSaving(true);
    try {
      await madrasaApi.createExpense({
        category,
        amount: num,
        expense_date: expenseDate,
        note: note.trim() || CATEGORY_LABELS[category],
        created_by: user?.id ?? null,
      });
      await invalidate();
      setAmount('');
      setNote('');
      setModalOpen(false);
      showToast('Kharcha darj ho gaya.');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Kharcha darj karne mein masla aaya.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (isLoading || !data) return <LoadingState message="Akhrajat aur hisab load ho raha hai..." />;

  const maxBar = Math.max(accounts.totalOperationalIncome, accounts.totalExpenses, 1);
  const incomePct = Math.round((accounts.totalOperationalIncome / maxBar) * 100);
  const expensePct = Math.round((accounts.totalExpenses / maxBar) * 100);

  return (
    <div className="flex flex-col gap-gutter-lg">
      <PageHeader
        urduTitle="اخراجات و حساب"
        subtitle={`Expenses & Accounts • ${formatMonthLabel(`${selectedMonth}-01`)}`}
        actions={
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <input
              type="month"
              aria-label="Mahina chunein"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="min-h-[44px] px-gutter-sm rounded-md bg-surface text-on-surface border border-outline font-body text-body-sm tabular-nums"
            />
            <div className="inline-flex rounded-md bg-surface-variant border border-outline p-1">
              <Link
                to="/donations"
                className="min-h-[38px] px-3 rounded-sm text-on-surface hover:text-primary-ink font-label text-label-sm inline-flex items-center"
              >
                Chanda
              </Link>
              <span className="min-h-[38px] px-3 rounded-sm bg-primary text-on-primary font-label text-label-sm inline-flex items-center">
                Kharchay
              </span>
            </div>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-gutter-xs min-h-[44px] px-gutter-md rounded-md bg-primary text-on-primary hover:bg-primary-dark font-label text-label-md whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                add_circle
              </span>
              <span>Kharcha Darj Karein</span>
            </button>
          </div>
        }
      />

      {/* Operational Income / Expense / Balance Card */}
      <section className="bg-surface rounded-lg border border-outline p-gutter-md md:p-gutter-lg noor-shadow-card flex flex-col gap-gutter-md">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md tabular-nums">
          <div>
            <span className="block font-label text-label-sm text-on-surface-variant">
              Kul Operational Income
            </span>
            <p className="font-headline text-headline-md text-on-success-container mt-0.5">
              {formatRs(accounts.totalOperationalIncome)}
            </p>
            <span className="font-body text-body-sm text-on-surface-variant">
              Fees {formatRs(accounts.feeIncome)} + Aam Chanda {formatRs(accounts.nonZakatDonationIncome)}
            </span>
          </div>

          <div>
            <span className="block font-label text-label-sm text-on-surface-variant">Kul Kharcha</span>
            <p className="font-headline text-headline-md text-error mt-0.5">
              {formatRs(accounts.totalExpenses)}
            </p>
            <span className="font-body text-body-sm text-on-surface-variant">
              Is mahine ke darj shuda akhrajat
            </span>
          </div>

          <div>
            <span className="block font-label text-label-sm text-on-surface-variant">
              Bachat / Net Balance
            </span>
            <p
              className={`font-headline text-headline-md mt-0.5 ${
                accounts.netBalance >= 0 ? 'text-primary-ink' : 'text-error'
              }`}
            >
              {formatRs(accounts.netBalance)}
            </p>
            <span className="font-body text-body-sm text-on-surface-variant">
              Zakat is bachat mein shamil nahi
            </span>
          </div>
        </div>

        {/* Income vs Expense Comparison Bar */}
        <div className="flex flex-col gap-gutter-xs pt-gutter-sm border-t border-outline">
          <div className="flex items-center gap-gutter-sm">
            <span className="w-20 font-label text-label-sm text-on-surface-variant">Income</span>
            <div className="flex-1 h-3 rounded-full bg-surface-variant overflow-hidden">
              <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${incomePct}%` }} />
            </div>
          </div>
          <div className="flex items-center gap-gutter-sm">
            <span className="w-20 font-label text-label-sm text-on-surface-variant">Kharcha</span>
            <div className="flex-1 h-3 rounded-full bg-surface-variant overflow-hidden">
              <div className="h-full bg-error rounded-full transition-all" style={{ width: `${expensePct}%` }} />
            </div>
          </div>
        </div>

        {/* Zakat Isolation Callout */}
        <div className="px-gutter-md py-gutter-sm rounded-md bg-accent-container/65 border border-accent/50 flex flex-wrap items-center justify-between gap-2">
          <span className="font-body text-body-sm text-on-accent-container">
            Alag Zakat Fund (Is Mahine): <strong className="tabular-nums">{formatRs(accounts.zakatFundIsolated)}</strong> — Operational aamdani mein shamil nahi
          </span>
          <Link to="/donations" className="font-label text-label-sm text-primary-ink hover:underline">
            Zakat Hisab Dekhein
          </Link>
        </div>
      </section>

      {/* Category Totals */}
      <section className="grid grid-cols-2 md:grid-cols-3 gap-gutter-sm tabular-nums">
        {(Object.keys(CATEGORY_LABELS) as ExpenseCategory[]).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter((prev) => (prev === cat ? 'all' : cat))}
            className={`text-left rounded-lg border p-gutter-md transition-colors noor-shadow-card ${
              categoryFilter === cat
                ? 'bg-primary-container border-primary-ink'
                : 'bg-surface border-outline hover:bg-surface-variant/60'
            }`}
          >
            <span className="block font-label text-label-sm text-on-surface-variant">
              {CATEGORY_LABELS[cat]}
            </span>
            <p className="font-headline text-headline-sm text-on-surface mt-1">
              {formatRs(categoryTotals[cat])}
            </p>
          </button>
        ))}
      </section>

      {/* Expense Ledger */}
      <section className="flex flex-col gap-gutter-sm">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-headline-sm text-on-background">Akhrajat ki Tafseel</h2>
          {categoryFilter !== 'all' && (
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className="font-label text-label-sm text-primary-ink hover:underline"
            >
              Sab categories dikhayein
            </button>
          )}
        </div>

        {monthExpenses.length === 0 ? (
          <EmptyState title="Is mahine koi kharcha darj nahi" icon="account_balance_wallet" />
        ) : (
          <div className="bg-surface rounded-lg border border-outline divide-y divide-outline noor-shadow-card">
            {monthExpenses.map((exp) => (
              <div key={exp.id} className="p-gutter-md flex items-center justify-between gap-gutter-sm">
                <div className="min-w-0">
                  <div className="flex items-center gap-gutter-xs">
                    <StatusChip label={CATEGORY_LABELS[exp.category]} tone="neutral" />
                    <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
                      {formatReadableDate(exp.expense_date)}
                    </span>
                  </div>
                  <p className="font-title text-title-md text-on-surface mt-1">{exp.note}</p>
                </div>
                <span className="font-headline text-headline-sm text-error tabular-nums shrink-0">
                  {formatRs(exp.amount)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Add Expense Modal */}
      <Modal
        open={modalOpen}
        title="Naya Kharcha Darj Karein"
        subtitle="Madrasa ke operational kharchay darj karein"
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleAddExpense} className="flex flex-col gap-gutter-md">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="min-h-[44px] px-gutter-sm rounded bg-surface text-on-surface border border-outline font-body text-body-md"
              >
                {(Object.keys(CATEGORY_LABELS) as ExpenseCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface">Raqam (Rs)</span>
              <input
                type="number"
                required
                min={1}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="5000"
                className="min-h-[44px] px-gutter-md rounded bg-surface text-on-surface border border-outline font-body text-body-md tabular-nums"
              />
            </label>
          </div>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Tareekh</span>
            <input
              type="date"
              value={expenseDate}
              onChange={(e) => setExpenseDate(e.target.value)}
              className="min-h-[44px] px-gutter-md rounded bg-surface text-on-surface border border-outline font-body text-body-md tabular-nums"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Note / Tafseel</span>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Masalan: LESCO bijli bill"
              className="min-h-[44px] px-gutter-md rounded bg-surface text-on-surface border border-outline font-body text-body-md"
            />
          </label>
          <div className="flex justify-end gap-gutter-sm pt-gutter-xs">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-[44px] px-gutter-md rounded-md border border-outline font-label text-label-md"
            >
              Mansookh
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-gutter-lg rounded-md bg-primary text-on-primary font-label text-label-md"
            >
              {saving ? 'Save ho raha hai...' : 'Save Karein'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
