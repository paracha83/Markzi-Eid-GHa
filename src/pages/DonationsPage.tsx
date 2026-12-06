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
import { LogoMark } from '../components/ui/LogoMark';
import { formatRs, summarizeDonationsWithZakatIsolation } from '../utils/finance';
import { formatReadableDate, getLocalDateString } from '../utils/date';
import type { Donation, DonationType } from '../types/database';

export function DonationsPage() {
  const { data, isLoading } = useMadrasaData();
  const { user } = useAuth();
  const invalidate = useInvalidateMadrasa();
  const { showToast } = useToast();

  const [typeFilter, setTypeFilter] = useState<'all' | DonationType>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [donorName, setDonorName] = useState('');
  const [donationType, setDonationType] = useState<DonationType>('sadqat');
  const [amount, setAmount] = useState('');
  const [donationDate, setDonationDate] = useState(getLocalDateString());
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const [receiptTarget, setReceiptTarget] = useState<Donation | null>(null);

  const summary = useMemo(
    () => summarizeDonationsWithZakatIsolation(data?.donations || []),
    [data?.donations],
  );

  const filteredDonations = useMemo(() => {
    if (!data) return [];
    const list =
      typeFilter === 'all'
        ? data.donations
        : data.donations.filter((d) => d.donation_type === typeFilter);
    return [...list].sort((a, b) => b.donation_date.localeCompare(a.donation_date));
  }, [data, typeFilter]);

  const handleCreateDonation = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!donorName.trim() || Number.isNaN(numericAmount) || numericAmount <= 0) {
      showToast('Dene wale ka naam aur durust raqam darj karein.', 'error');
      return;
    }
    setSaving(true);
    try {
      const created = await madrasaApi.createDonation({
        donor_name: donorName.trim(),
        donation_type: donationType,
        amount: numericAmount,
        donation_date: donationDate,
        note: note.trim(),
        created_by: user?.id ?? null,
      });
      await invalidate();
      setDonorName('');
      setAmount('');
      setNote('');
      setModalOpen(false);
      setReceiptTarget(created);
      showToast(`Chanda rasid ${created.receipt_no} darj ho gayi.`);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Chanda darj karne mein masla aaya.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (isLoading || !data) return <LoadingState message="Chanda aur Zakat ka hisab load ho raha hai..." />;

  const typeLabel = (t: DonationType) =>
    t === 'zakat' ? 'Zakat' : t === 'sadqat' ? 'Sadqat' : t === 'atiyat' ? 'Atiyat' : 'General';

  return (
    <div className="flex flex-col gap-gutter-lg">
      <PageHeader
        urduTitle="چندہ و زکوٰۃ"
        subtitle="Donations & Zakat (Strict Fund Isolation)"
        actions={
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <div className="inline-flex rounded-md bg-surface-variant border border-outline p-1">
              <span className="min-h-[38px] px-3 rounded-sm bg-primary text-on-primary font-label text-label-sm inline-flex items-center">
                Chanda
              </span>
              <Link
                to="/expenses"
                className="min-h-[38px] px-3 rounded-sm text-on-surface hover:text-primary-ink font-label text-label-sm inline-flex items-center"
              >
                Hisab / Kharchay
              </Link>
            </div>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-gutter-xs min-h-[44px] px-gutter-md rounded-md bg-accent text-on-accent hover:opacity-90 font-label text-label-md whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                add
              </span>
              <span>Chanda Darj Karein</span>
            </button>
          </div>
        }
      />

      {/* Strictly Segregated Fund Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md tabular-nums">
        <article className="bg-accent-container rounded-lg border-2 border-accent p-gutter-md noor-shadow-card">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-label-md text-on-accent-container font-semibold">
              Zakat Fund (Alag Hisab)
            </span>
            <span className="material-symbols-outlined text-[20px] text-on-accent-container" aria-hidden="true">
              verified_user
            </span>
          </div>
          <p className="font-headline text-headline-md text-on-accent-container mt-1">
            {formatRs(summary.zakatTotal)}
          </p>
          <span className="block font-body text-body-sm text-on-accent-container/85 mt-1">
            Aam madrasa kharchon mein shamil nahi
          </span>
        </article>

        <article className="bg-surface rounded-lg border border-outline p-gutter-md noor-shadow-card">
          <span className="block font-label text-label-md text-on-surface-variant">
            Operational Chanda (Zakat ke baghair)
          </span>
          <p className="font-headline text-headline-md text-primary-ink mt-1">
            {formatRs(summary.generalAndOtherTotal)}
          </p>
          <span className="block font-body text-body-sm text-on-surface-variant mt-1">
            Sadqat + Atiyat + General
          </span>
        </article>

        <article className="bg-surface rounded-lg border border-outline p-gutter-md noor-shadow-card">
          <span className="block font-label text-label-md text-on-surface-variant">Sadqat</span>
          <p className="font-headline text-headline-md text-on-surface mt-1">
            {formatRs(summary.sadqatTotal)}
          </p>
          <span className="block font-body text-body-sm text-on-surface-variant mt-1">Kitaben o talba zaroorat</span>
        </article>

        <article className="bg-surface rounded-lg border border-outline p-gutter-md noor-shadow-card">
          <span className="block font-label text-label-md text-on-surface-variant">Atiyat o Aam Chanda</span>
          <p className="font-headline text-headline-md text-on-surface mt-1">
            {formatRs(summary.atiyatTotal + summary.generalTotal)}
          </p>
          <span className="block font-body text-body-sm text-on-surface-variant mt-1">
            Atiyat: {formatRs(summary.atiyatTotal)} • Box: {formatRs(summary.generalTotal)}
          </span>
        </article>
      </section>

      {/* Zakat Separation Info Strip */}
      <div className="px-gutter-md py-gutter-sm rounded-md bg-accent-container/70 border border-accent/60 flex items-center gap-gutter-sm">
        <span className="material-symbols-outlined text-[20px] text-on-accent-container shrink-0" aria-hidden="true">
          info
        </span>
        <p className="font-body text-body-sm text-on-accent-container">
          Sharai usool ke mutabiq Zakat fund bilkul alag rakha jata hai aur sirf mustahiqeen par kharch hota hai. Ise aam madrasa aamdani mein nahi milaya jata.
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-gutter-xs">
        {(['all', 'zakat', 'sadqat', 'atiyat', 'general'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTypeFilter(t)}
            className={`min-h-[44px] px-gutter-md rounded-md border font-label text-label-md transition-colors ${
              typeFilter === t
                ? 'bg-primary text-on-primary border-primary'
                : 'bg-surface text-on-surface border-outline hover:bg-surface-variant'
            }`}
          >
            {t === 'all' ? 'Sab' : typeLabel(t)}
          </button>
        ))}
      </div>

      {/* Donation Records */}
      {filteredDonations.length === 0 ? (
        <EmptyState title="Is qisam ka koi chanda darj nahi" icon="volunteer_activism" />
      ) : (
        <section className="bg-surface rounded-lg border border-outline divide-y divide-outline noor-shadow-card">
          {filteredDonations.map((d) => (
            <div
              key={d.id}
              className="p-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-gutter-xs">
                  <StatusChip
                    label={typeLabel(d.donation_type)}
                    tone={d.donation_type === 'zakat' ? 'accent' : d.donation_type === 'sadqat' ? 'primary' : 'neutral'}
                  />
                  <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
                    {d.receipt_no} • {formatReadableDate(d.donation_date)}
                  </span>
                </div>
                <h2 className="font-title text-title-md text-on-surface mt-1">{d.donor_name}</h2>
                {d.note && <p className="font-body text-body-sm text-on-surface-variant">{d.note}</p>}
              </div>

              <div className="flex items-center gap-gutter-md shrink-0">
                <span className="font-headline text-headline-sm text-primary-ink tabular-nums">
                  {formatRs(d.amount)}
                </span>
                <button
                  type="button"
                  onClick={() => setReceiptTarget(d)}
                  className="inline-flex items-center gap-1 min-h-[44px] px-3 rounded-md bg-surface-variant text-primary-ink border border-outline hover:bg-primary-container font-label text-label-sm"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    receipt_long
                  </span>
                  <span>Rasid</span>
                </button>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Create Donation Modal */}
      <Modal
        open={modalOpen}
        title="Naya Chanda / Zakat Darj Karein"
        subtitle="Zakat aur Sadqat/Atiyat ka hisab alag darj hota hai"
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleCreateDonation} className="flex flex-col gap-gutter-md">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Dene wale ka naam (Donor)</span>
            <input
              type="text"
              required
              value={donorName}
              onChange={(e) => setDonorName(e.target.value)}
              placeholder="Masalan: Haji Muhammad Yousuf"
              className="min-h-[44px] px-gutter-md rounded bg-surface text-on-surface border border-outline font-body text-body-md"
            />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface">Qisam (Fund Type)</span>
              <select
                value={donationType}
                onChange={(e) => setDonationType(e.target.value as DonationType)}
                className="min-h-[44px] px-gutter-sm rounded bg-surface text-on-surface border border-outline font-body text-body-md"
              >
                <option value="zakat">Zakat (Alag Hisab)</option>
                <option value="sadqat">Sadqat</option>
                <option value="atiyat">Atiyat</option>
                <option value="general">General / Aam Chanda</option>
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
                placeholder="10000"
                className="min-h-[44px] px-gutter-md rounded bg-surface text-on-surface border border-outline font-body text-body-md tabular-nums"
              />
            </label>
          </div>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Tareekh</span>
            <input
              type="date"
              value={donationDate}
              onChange={(e) => setDonationDate(e.target.value)}
              className="min-h-[44px] px-gutter-md rounded bg-surface text-on-surface border border-outline font-body text-body-md tabular-nums"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Note / Tafseel</span>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Mustahiq talba ya madrasa mad"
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
              {saving ? 'Mahfooz ho raha hai...' : 'Rasid Banayein'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Donation Receipt Modal */}
      <Modal
        open={Boolean(receiptTarget)}
        title={`Chanda Rasid — ${receiptTarget?.receipt_no || ''}`}
        onClose={() => setReceiptTarget(null)}
      >
        {receiptTarget && (
          <div className="flex flex-col gap-gutter-md">
            <div className="print-only-card rounded-lg p-gutter-md border-4 border-double border-accent bg-surface relative overflow-hidden">
              <div className="noor-star-lattice opacity-[0.06] pointer-events-none absolute inset-0" aria-hidden="true" />
              <div className="relative z-10 flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between border-b border-outline pb-gutter-sm">
                  <div className="flex items-center gap-2">
                    <LogoMark variant="full" customSrc={data.madrasa_settings.logo_url} sizeClass="w-10 h-10" />
                    <div>
                      <p className="font-title text-title-md text-primary-ink">{data.madrasa_settings.madrasa_name}</p>
                      <span className="font-label text-label-sm text-on-surface-variant">Chanda Rasid</span>
                    </div>
                  </div>
                  <div className="text-right tabular-nums">
                    <span className="block font-label text-label-md text-primary-ink">{receiptTarget.receipt_no}</span>
                    <span className="block font-body text-body-sm text-on-surface-variant">
                      {formatReadableDate(receiptTarget.donation_date)}
                    </span>
                  </div>
                </div>
                <dl className="divide-y divide-outline">
                  <div className="py-1.5 flex justify-between">
                    <dt className="text-body-sm text-on-surface-variant">Donor</dt>
                    <dd className="font-title text-title-md text-on-surface">{receiptTarget.donor_name}</dd>
                  </div>
                  <div className="py-1.5 flex justify-between">
                    <dt className="text-body-sm text-on-surface-variant">Mad / Fund</dt>
                    <dd className="font-label text-label-md text-on-surface">{typeLabel(receiptTarget.donation_type)}</dd>
                  </div>
                  <div className="py-2 flex justify-between bg-primary-container/50 px-2 rounded">
                    <dt className="font-title text-title-md text-primary-ink">Kul Raqam</dt>
                    <dd className="font-headline text-headline-sm text-primary-ink tabular-nums">
                      {formatRs(receiptTarget.amount)}
                    </dd>
                  </div>
                </dl>
                {receiptTarget.note && (
                  <p className="font-body text-body-sm text-on-surface-variant">Note: {receiptTarget.note}</p>
                )}
              </div>
            </div>
            <div className="no-print flex justify-end gap-gutter-sm">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1 min-h-[44px] px-gutter-md rounded-md border border-primary-ink text-primary-ink font-label text-label-md"
              >
                <span className="material-symbols-outlined text-[18px]">print</span>
                <span>Print</span>
              </button>
              <button
                type="button"
                onClick={() => setReceiptTarget(null)}
                className="min-h-[44px] px-gutter-lg rounded-md bg-primary text-on-primary font-label text-label-md"
              >
                Band karein
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
