import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMadrasaData, useInvalidateMadrasa } from '../hooks/useMadrasaData';
import { useAuth } from '../hooks/useAuth';
import { useRole } from '../hooks/useRole';
import { useToast } from '../hooks/useToast';
import { madrasaApi } from '../services/api';
import { PageHeader } from '../components/ui/PageHeader';
import { StatCard } from '../components/ui/StatCard';
import { StatusChip } from '../components/ui/StatusChip';
import { EmptyState } from '../components/ui/EmptyState';
import { LoadingState } from '../components/ui/LoadingState';
import { Modal } from '../components/ui/Modal';
import { calculateMonthlyFeeSummary, calculatePayableFee, formatRs } from '../utils/finance';
import { buildWhatsAppUrl, interpolateMessageTemplate } from '../utils/whatsapp';
import { formatMonthLabel, getLocalMonthStart } from '../utils/date';
import type { PaymentMethod, Student } from '../types/database';

export function FeesOverviewPage() {
  const { data, isLoading } = useMadrasaData();
  const invalidate = useInvalidateMadrasa();
  const { user } = useAuth();
  const { canUndoFee } = useRole();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [monthValue, setMonthValue] = useState(() => getLocalMonthStart().slice(0, 7));
  const [filterTab, setFilterTab] = useState<'all' | 'paid' | 'pending'>('all');
  const [search, setSearch] = useState('');

  const [payModalStudent, setPayModalStudent] = useState<Student | null>(null);
  const [payAmount, setPayAmount] = useState('1500');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('cash');
  const [paying, setPaying] = useState(false);

  const [undoPaymentId, setUndoPaymentId] = useState<string | null>(null);

  const feeMonth = `${monthValue}-01`;

  const paymentByStudent = useMemo(() => {
    const map = new Map<string, NonNullable<typeof data>['fee_payments'][number]>();
    if (!data) return map;
    for (const p of data.fee_payments) {
      if (p.fee_month === feeMonth) map.set(p.student_id, p);
    }
    return map;
  }, [data, feeMonth]);

  if (isLoading || !data) return <LoadingState message="Fees ka hisab load ho raha hai..." />;

  const activeStudents = data.students.filter((s) => s.is_active);
  const classMap = new Map(data.classes.map((c) => [c.id, c.name]));
  const summary = calculateMonthlyFeeSummary(data.students, data.fee_payments, feeMonth);

  const filteredStudents = activeStudents.filter((s) => {
    const payable = calculatePayableFee(s.monthly_fee, s.discount);
    const paid = paymentByStudent.has(s.id) || payable === 0;
    if (filterTab === 'paid' && !paid) return false;
    if (filterTab === 'pending' && paid) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      s.full_name.toLowerCase().includes(q) ||
      s.father_name.toLowerCase().includes(q) ||
      s.admission_no.toLowerCase().includes(q)
    );
  });

  const openPayModal = (st: Student) => {
    setPayModalStudent(st);
    setPayAmount(String(calculatePayableFee(st.monthly_fee, st.discount)));
    setPayMethod('cash');
  };

  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payModalStudent) return;
    setPaying(true);
    try {
      const created = await madrasaApi.recordFeePayment({
        student_id: payModalStudent.id,
        fee_month: feeMonth,
        amount: Math.max(0, Number(payAmount) || 0),
        payment_method: payMethod,
        received_by: user?.id ?? null,
        received_by_name: user?.full_name || 'Muhasib',
      });
      await invalidate();
      setPayModalStudent(null);
      showToast('Fees ada ho gayi — Rasid tayyar hai');
      navigate(`/fees/receipt/${created.id}`);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Fees darj nahi ho saki', 'error');
    } finally {
      setPaying(false);
    }
  };

  const handleUndo = async () => {
    if (!undoPaymentId) return;
    try {
      await madrasaApi.undoFeePayment(undoPaymentId);
      await invalidate();
      setUndoPaymentId(null);
      showToast('Fee payment wapas le li gayi');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Wapas nahi ho saki', 'error');
    }
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      <PageHeader
        urduTitle="فیس کا حساب"
        subtitle={`Fees Overview • ${formatMonthLabel(feeMonth)}`}
        actions={
          <input
            type="month"
            aria-label="Mahina chunein"
            value={monthValue}
            onChange={(e) => setMonthValue(e.target.value)}
            className="min-h-[44px] px-gutter-md rounded bg-surface text-on-surface border border-outline font-body text-body-md tabular-nums"
          />
        }
      />

      <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
        <StatCard label="Mahine ka Kul" value={formatRs(summary.totalExpected)} tone="primary" />
        <StatCard
          label="Wasool"
          value={formatRs(summary.totalCollected)}
          sublabel={`${summary.paidCount} talba ada`}
          tone="success"
        />
        <StatCard
          label="Baqaya"
          value={formatRs(summary.totalPending)}
          sublabel={`${summary.pendingCount} talba baqaya`}
          tone="error"
        />
      </section>

      <section className="bg-surface rounded-lg border border-outline p-gutter-md noor-shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-xs" role="tablist">
          {[
            { id: 'all', label: 'Sab' },
            { id: 'paid', label: 'Ada' },
            { id: 'pending', label: 'Baqaya' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filterTab === tab.id}
              onClick={() => setFilterTab(tab.id as 'all' | 'paid' | 'pending')}
              className={`min-h-[44px] px-gutter-md rounded-md font-label text-label-md border whitespace-nowrap ${
                filterTab === tab.id
                  ? 'bg-primary text-on-primary border-primary'
                  : 'bg-surface-variant text-on-surface border-outline'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Talib talash karein..."
          aria-label="Talib talash karein"
          className="min-h-[44px] px-gutter-md rounded bg-surface text-on-surface border border-outline font-body text-body-md sm:w-64"
        />
      </section>

      {activeStudents.length === 0 ? (
        <EmptyState title="Pehle talba shamil karein" icon="payments" />
      ) : filteredStudents.length === 0 ? (
        <EmptyState title="Is filter mein koi record nahi" icon="filter_list" />
      ) : (
        <section className="flex flex-col gap-gutter-sm">
          {filteredStudents.map((st) => {
            const payable = calculatePayableFee(st.monthly_fee, st.discount);
            const payment = paymentByStudent.get(st.id);
            const isPaid = Boolean(payment) || payable === 0;
            const clsName = classMap.get(st.class_id) || '';

            const reminderMsg = interpolateMessageTemplate(data.madrasa_settings.wa_fee_template, {
              father: st.father_name,
              student: st.full_name,
              class: clsName,
              month: formatMonthLabel(feeMonth),
              amount: payable,
              madrasa: data.madrasa_settings.madrasa_name,
            });
            const waUrl = buildWhatsAppUrl(st.phone, reminderMsg, data.madrasa_settings.country_code);

            return (
              <article
                key={st.id}
                className="bg-surface rounded-lg border border-outline p-gutter-md noor-shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-label text-label-sm text-primary-ink tabular-nums">{st.admission_no}</span>
                    <span className="font-label text-label-sm text-on-surface-variant">• {clsName}</span>
                    <StatusChip label={isPaid ? 'Ada' : 'Baqaya'} tone={isPaid ? 'success' : 'error'} />
                  </div>
                  <h2 className="font-title text-title-md text-on-surface mt-0.5">{st.full_name}</h2>
                  <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
                    Walid: {st.father_name} • Qabil-e-Ada: {formatRs(payable)}
                    {payment ? ` • Rasid ${payment.receipt_no}` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-gutter-xs shrink-0">
                  {payment ? (
                    <>
                      <Link
                        to={`/fees/receipt/${payment.id}`}
                        className="inline-flex items-center gap-1 min-h-[44px] px-gutter-md rounded-md bg-primary-container text-primary-ink border border-primary-ink/25 hover:bg-primary hover:text-on-primary transition-colors font-label text-label-md whitespace-nowrap"
                      >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          receipt_long
                        </span>
                        <span>Rasid dekhein</span>
                      </Link>
                      {canUndoFee && (
                        <button
                          type="button"
                          onClick={() => setUndoPaymentId(payment.id)}
                          className="min-h-[44px] px-gutter-md rounded-md bg-error-container text-on-error-container border border-error/20 font-label text-label-md whitespace-nowrap"
                        >
                          Wapas
                        </button>
                      )}
                    </>
                  ) : payable > 0 ? (
                    <>
                      {st.whatsapp_enabled && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 min-h-[44px] px-gutter-md rounded-md bg-whatsapp text-on-whatsapp hover:opacity-90 font-label text-label-md whitespace-nowrap"
                        >
                          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                            chat
                          </span>
                          <span>Yaad-dahani</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => openPayModal(st)}
                        className="inline-flex items-center gap-1 min-h-[44px] px-gutter-md rounded-md bg-primary text-on-primary hover:bg-primary-dark font-label text-label-md whitespace-nowrap"
                      >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          check_circle
                        </span>
                        <span>Ada ho gayi</span>
                      </button>
                    </>
                  ) : (
                    <StatusChip label="Muaf (Full Discount)" tone="accent" />
                  )}
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Pay Fee Modal */}
      <Modal
        open={Boolean(payModalStudent)}
        title="Fees Wasooli Darj Karein"
        subtitle={payModalStudent ? `${payModalStudent.full_name} • ${formatMonthLabel(feeMonth)}` : undefined}
        onClose={() => setPayModalStudent(null)}
      >
        <form onSubmit={handleConfirmPayment} className="flex flex-col gap-gutter-md">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Raqam (Rs)</span>
            <input
              type="number"
              min={0}
              required
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
              className="min-h-[44px] px-gutter-md rounded bg-surface text-on-surface border border-outline font-body text-body-md tabular-nums"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Payment Method</span>
            <select
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
              className="min-h-[44px] px-gutter-md rounded bg-surface text-on-surface border border-outline font-body text-body-md"
            >
              <option value="cash">Cash (Naqad)</option>
              <option value="jazzcash">JazzCash</option>
              <option value="easypaisa">EasyPaisa</option>
              <option value="bank">Bank Transfer</option>
            </select>
          </label>
          <div className="flex justify-end gap-gutter-sm pt-2">
            <button
              type="button"
              onClick={() => setPayModalStudent(null)}
              className="min-h-[44px] px-gutter-md rounded-md border border-outline font-label text-label-md"
            >
              Mansookh
            </button>
            <button
              type="submit"
              disabled={paying}
              className="min-h-[44px] px-gutter-lg rounded-md bg-primary text-on-primary font-label text-label-md"
            >
              {paying ? 'Save...' : 'Adaegi Confirm Karein'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Undo Payment Confirm Modal */}
      <Modal
        open={Boolean(undoPaymentId)}
        title="Fee Payment Wapas Lein"
        onClose={() => setUndoPaymentId(null)}
      >
        <p className="font-body text-body-md text-on-surface mb-gutter-md">
          Kya aap is mahine ki fee rasid wapas lena chahte hain?
        </p>
        <div className="flex justify-end gap-gutter-sm">
          <button
            type="button"
            onClick={() => setUndoPaymentId(null)}
            className="min-h-[44px] px-gutter-md rounded-md border border-outline font-label text-label-md"
          >
            Nahi
          </button>
          <button
            type="button"
            onClick={handleUndo}
            className="min-h-[44px] px-gutter-md rounded-md bg-error text-on-error font-label text-label-md"
          >
            Haan, Wapas Lein
          </button>
        </div>
      </Modal>
    </div>
  );
}
