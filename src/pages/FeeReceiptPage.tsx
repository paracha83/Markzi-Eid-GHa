import { Link, useParams } from 'react-router-dom';
import { useMadrasaData } from '../hooks/useMadrasaData';
import { LogoMark } from '../components/ui/LogoMark';
import { LoadingState } from '../components/ui/LoadingState';
import { EmptyState } from '../components/ui/EmptyState';
import { formatRs } from '../utils/finance';
import { buildWhatsAppUrl } from '../utils/whatsapp';
import { formatMonthLabel, formatReadableDate } from '../utils/date';

export function FeeReceiptPage() {
  const { paymentId } = useParams();
  const { data, isLoading } = useMadrasaData();

  if (isLoading || !data) return <LoadingState message="Rasid tayyar ho rahi hai..." />;

  const payment = data.fee_payments.find((p) => p.id === paymentId);
  const student = payment ? data.students.find((s) => s.id === payment.student_id) : undefined;
  if (!payment || !student) {
    return (
      <EmptyState
        title="Fee rasid nahi mili"
        icon="receipt_long"
        action={
          <Link to="/fees" className="min-h-[44px] px-gutter-lg rounded-md bg-primary text-on-primary inline-flex items-center font-label text-label-md">
            Fees par wapas jayein
          </Link>
        }
      />
    );
  }

  const className = data.classes.find((c) => c.id === student.class_id)?.name || '';
  const monthLabel = formatMonthLabel(payment.fee_month);
  const paidDate = formatReadableDate(payment.paid_at);

  const methodLabel =
    payment.payment_method === 'jazzcash'
      ? 'JazzCash'
      : payment.payment_method === 'easypaisa'
        ? 'EasyPaisa'
        : payment.payment_method === 'bank'
          ? 'Bank Transfer'
          : 'Cash';

  const waReceiptText = `Assalamu alaikum ${student.father_name} sahab. ${student.full_name} (${student.admission_no}) ki ${monthLabel} ki fees ${formatRs(payment.amount)} (${methodLabel}) wasool ho gayi hai. Rasid #: ${payment.receipt_no}. Jazakallah khair. - ${data.madrasa_settings.madrasa_name}`;
  const waUrl = buildWhatsAppUrl(student.phone, waReceiptText, data.madrasa_settings.country_code);

  return (
    <div className="max-w-lg mx-auto w-full flex flex-col gap-gutter-lg">
      {/* Official Double-Gold Bordered Receipt */}
      <article className="print-only-card bg-surface rounded-lg p-gutter-lg border-4 border-double border-accent noor-shadow-card relative overflow-hidden">
        <div className="noor-star-lattice opacity-[0.06] pointer-events-none absolute inset-0" aria-hidden="true" />

        <div className="relative z-10 flex flex-col gap-gutter-md">
          <header className="flex items-start justify-between gap-2 pb-gutter-md border-b border-outline">
            <div className="flex items-center gap-gutter-sm">
              <LogoMark variant="full" customSrc={data.madrasa_settings.logo_url} sizeClass="w-12 h-12" />
              <div>
                <h1 dir="rtl" lang="ur" className="font-urdu text-urdu-sm text-primary-ink text-left">
                  مرکزی عیدگاہ شریف
                </h1>
                <p className="font-label text-label-sm text-on-surface-variant">
                  {data.madrasa_settings.madrasa_name}
                </p>
              </div>
            </div>
            <div className="text-right tabular-nums">
              <span className="block font-label text-label-md text-primary-ink">{payment.receipt_no}</span>
              <span className="block font-body text-body-sm text-on-surface-variant">{paidDate}</span>
            </div>
          </header>

          <dl className="divide-y divide-outline">
            <div className="py-gutter-xs flex items-center justify-between gap-2">
              <dt className="font-body text-body-sm text-on-surface-variant">Talib ka naam</dt>
              <dd className="font-title text-title-md text-on-surface">{student.full_name}</dd>
            </div>
            <div className="py-gutter-xs flex items-center justify-between gap-2">
              <dt className="font-body text-body-sm text-on-surface-variant">Class</dt>
              <dd className="font-label text-label-md text-on-surface tabular-nums">
                {className} ({student.admission_no})
              </dd>
            </div>
            <div className="py-gutter-xs flex items-center justify-between gap-2">
              <dt className="font-body text-body-sm text-on-surface-variant">Mahina</dt>
              <dd className="font-label text-label-md text-on-surface">{monthLabel}</dd>
            </div>
            <div className="py-gutter-xs flex items-center justify-between gap-2">
              <dt className="font-body text-body-sm text-on-surface-variant">Payment Method</dt>
              <dd className="font-label text-label-md text-on-surface">{methodLabel}</dd>
            </div>
            <div className="py-gutter-xs flex items-center justify-between gap-2">
              <dt className="font-body text-body-sm text-on-surface-variant">Received by</dt>
              <dd className="font-label text-label-md text-on-surface">
                {payment.received_by_name || 'Muhasib'}
              </dd>
            </div>
            <div className="py-gutter-sm flex items-center justify-between bg-primary-container/60 px-gutter-sm rounded-sm mt-1">
              <dt className="font-title text-title-md text-on-primary-container">Kul Raqam</dt>
              <dd className="font-headline text-headline-md text-primary-ink tabular-nums">
                {formatRs(payment.amount)}
              </dd>
            </div>
          </dl>

          <footer className="pt-gutter-md border-t border-outline flex items-end justify-between">
            <div className="flex flex-col gap-1">
              <div className="w-28 border-b border-on-surface-variant/50 h-5" />
              <span className="font-label text-label-sm text-on-surface-variant">Dastkhat Muhasib</span>
            </div>
            <p className="font-display text-title-md text-primary-ink">Jazakallah khair</p>
          </footer>
        </div>
      </article>

      {/* Action Buttons */}
      <div className="no-print flex flex-col gap-gutter-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-xs">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-gutter-xs min-h-[48px] px-gutter-md rounded-md bg-surface text-primary-ink border border-primary-ink hover:bg-primary-container font-label text-label-lg"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              print
            </span>
            <span>Print</span>
          </button>

          {student.whatsapp_enabled && (
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-gutter-xs min-h-[48px] px-gutter-md rounded-md bg-whatsapp text-on-whatsapp hover:opacity-90 font-label text-label-md"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                chat
              </span>
              <span>WhatsApp par bhejein</span>
            </a>
          )}
        </div>

        <Link
          to="/fees"
          className="w-full inline-flex items-center justify-center min-h-[48px] rounded-md bg-primary text-on-primary hover:bg-primary-dark font-label text-label-lg"
        >
          Wapas
        </Link>
      </div>
    </div>
  );
}
