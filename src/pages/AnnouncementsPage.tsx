import { useMemo, useState } from 'react';
import { useMadrasaData, useInvalidateMadrasa } from '../hooks/useMadrasaData';
import { useAuth } from '../hooks/useAuth';
import { useRole } from '../hooks/useRole';
import { useToast } from '../hooks/useToast';
import { madrasaApi } from '../services/api';
import { PageHeader } from '../components/ui/PageHeader';
import { LoadingState } from '../components/ui/LoadingState';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { StatusChip } from '../components/ui/StatusChip';
import { formatReadableDate } from '../utils/date';
import { buildWhatsAppUrl } from '../utils/whatsapp';
import type { Announcement, AnnouncementAudience } from '../types/database';

export function AnnouncementsPage() {
  const { data, isLoading } = useMadrasaData();
  const { user } = useAuth();
  const { canWriteAnnouncements } = useRole();
  const invalidate = useInvalidateMadrasa();
  const { showToast } = useToast();

  const [audienceFilter, setAudienceFilter] = useState<'all' | AnnouncementAudience>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [audience, setAudience] = useState<AnnouncementAudience>('all');
  const [isPinned, setIsPinned] = useState(false);
  const [sendWhatsapp, setSendWhatsapp] = useState(true);
  const [saving, setSaving] = useState(false);

  const [shareAnnouncement, setShareAnnouncement] = useState<Announcement | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Announcement | null>(null);

  const sortedAnnouncements = useMemo(() => {
    if (!data) return [];
    const list = data.announcements.filter((a) => {
      if (audienceFilter === 'all') return true;
      return a.audience === audienceFilter;
    });
    return [...list].sort((a, b) => {
      if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
      return b.created_at.localeCompare(a.created_at);
    });
  }, [data, audienceFilter]);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) {
      showToast('Unwan aur paigham zaroori hai.', 'error');
      return;
    }
    setSaving(true);
    try {
      const created = await madrasaApi.createAnnouncement({
        title: title.trim(),
        message: message.trim(),
        audience,
        is_pinned: isPinned,
        send_whatsapp: sendWhatsapp,
        created_by: user?.id ?? null,
      });
      await invalidate();
      setTitle('');
      setMessage('');
      setAudience('all');
      setIsPinned(false);
      setFormOpen(false);
      showToast('Elan shaya ho gaya.');
      if (sendWhatsapp) {
        setShareAnnouncement(created);
      }
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Elan shaya karne mein masla aaya.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePin = async (item: Announcement) => {
    try {
      await madrasaApi.updateAnnouncement(item.id, { is_pinned: !item.is_pinned });
      await invalidate();
      showToast(item.is_pinned ? 'Elan unpin ho gaya.' : 'Elan pin kar diya gaya.');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Pin update nahi ho saka.', 'error');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await madrasaApi.deleteAnnouncement(deleteTarget.id);
      await invalidate();
      setDeleteTarget(null);
      showToast('Elan hazaf kar diya gaya.');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Delete karne mein masla aaya.', 'error');
    }
  };

  if (isLoading || !data) return <LoadingState message="Elanat load ho rahe hain..." />;

  const audienceLabel = (aud: AnnouncementAudience) =>
    aud === 'parents' ? 'Walidain' : aud === 'teachers' ? 'Asatiza' : 'Sab';

  const shareRecipients = (() => {
    if (!shareAnnouncement) return [];
    const text = `*${shareAnnouncement.title}*\n${shareAnnouncement.message}\n- ${data.madrasa_settings.madrasa_name}`;
    const list: Array<{ id: string; name: string; sub: string; url: string }> = [];
    if (shareAnnouncement.audience === 'all' || shareAnnouncement.audience === 'parents') {
      for (const s of data.students.filter((st) => st.is_active && st.whatsapp_enabled)) {
        list.push({
          id: `st-${s.id}`,
          name: `${s.father_name} (${s.full_name})`,
          sub: s.phone,
          url: buildWhatsAppUrl(s.phone, text, data.madrasa_settings.country_code),
        });
      }
    }
    if (shareAnnouncement.audience === 'all' || shareAnnouncement.audience === 'teachers') {
      for (const t of data.teachers.filter((tc) => tc.is_active && tc.phone)) {
        list.push({
          id: `tc-${t.id}`,
          name: t.full_name,
          sub: t.phone,
          url: buildWhatsAppUrl(t.phone, text, data.madrasa_settings.country_code),
        });
      }
    }
    return list;
  })();

  return (
    <div className="flex flex-col gap-gutter-lg">
      <PageHeader
        urduTitle="اعلانات"
        subtitle="Elanat aur Chuttiyan"
        actions={
          canWriteAnnouncements ? (
            <button
              type="button"
              onClick={() => setFormOpen((v) => !v)}
              className="inline-flex items-center gap-gutter-xs min-h-[44px] px-gutter-md rounded-md bg-accent text-on-accent hover:opacity-90 font-label text-label-md whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                campaign
              </span>
              <span>{formOpen ? 'Form Band Karein' : 'Naya Elan'}</span>
            </button>
          ) : undefined
        }
      />

      {/* New Announcement Form (Admin Only) */}
      {canWriteAnnouncements && formOpen && (
        <section className="bg-surface rounded-lg border border-outline p-gutter-md md:p-gutter-lg noor-shadow-card">
          <h2 className="font-headline text-headline-sm text-primary-ink mb-gutter-md">Naya Elan Likhein</h2>
          <form onSubmit={handlePublish} className="flex flex-col gap-gutter-md">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface">Title / Unwan</span>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Masalan: Eid ki chuttiyan"
                className="min-h-[44px] px-gutter-md rounded bg-surface text-on-surface border border-outline font-body text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface">Message / Paigham</span>
              <textarea
                rows={3}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Elan ki tafseel likhein..."
                className="px-gutter-md py-gutter-sm rounded bg-surface text-on-surface border border-outline font-body text-body-md"
              />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm items-center">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-on-surface">Audience</span>
                <select
                  value={audience}
                  onChange={(e) => setAudience(e.target.value as AnnouncementAudience)}
                  className="min-h-[44px] px-gutter-sm rounded bg-surface text-on-surface border border-outline font-body text-body-md"
                >
                  <option value="all">Sab (Walidain o Asatiza)</option>
                  <option value="parents">Sirf Walidain</option>
                  <option value="teachers">Sirf Asatiza</option>
                </select>
              </label>

              <label className="inline-flex items-center gap-gutter-sm min-h-[44px] cursor-pointer mt-2 sm:mt-5">
                <input
                  type="checkbox"
                  checked={isPinned}
                  onChange={(e) => setIsPinned(e.target.checked)}
                  className="w-4 h-4 rounded-sm border-outline text-primary focus:ring-primary"
                />
                <span className="font-body text-body-md text-on-surface">Sab se oopar Pin karein</span>
              </label>

              <label className="inline-flex items-center gap-gutter-sm min-h-[44px] cursor-pointer mt-2 sm:mt-5">
                <input
                  type="checkbox"
                  checked={sendWhatsapp}
                  onChange={(e) => setSendWhatsapp(e.target.checked)}
                  className="w-4 h-4 rounded-sm border-outline text-primary focus:ring-primary"
                />
                <span className="font-body text-body-md text-on-surface">WhatsApp share links banayein</span>
              </label>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="min-h-[48px] px-gutter-xl rounded-md bg-primary text-on-primary hover:bg-primary-dark font-label text-label-lg"
              >
                {saving ? 'Shaya ho raha hai...' : 'Elan Shaya Karein'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Audience Filter Tabs */}
      <div className="flex flex-wrap gap-gutter-xs">
        {(['all', 'parents', 'teachers'] as const).map((aud) => (
          <button
            key={aud}
            type="button"
            onClick={() => setAudienceFilter(aud)}
            className={`min-h-[44px] px-gutter-md rounded-md border font-label text-label-md transition-colors ${
              audienceFilter === aud
                ? 'bg-primary text-on-primary border-primary'
                : 'bg-surface text-on-surface border-outline hover:bg-surface-variant'
            }`}
          >
            {audienceLabel(aud)}
          </button>
        ))}
      </div>

      {/* Announcements List */}
      {sortedAnnouncements.length === 0 ? (
        <EmptyState title="Koi elan maujood nahi" icon="campaign" />
      ) : (
        <section className="flex flex-col gap-gutter-sm">
          {sortedAnnouncements.map((item) => (
            <article
              key={item.id}
              className={`bg-surface rounded-lg p-gutter-md md:p-gutter-lg noor-shadow-card flex flex-col gap-gutter-sm ${
                item.is_pinned ? 'border-2 border-accent' : 'border border-outline'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-gutter-xs">
                <div className="flex items-center gap-gutter-xs">
                  {item.is_pinned && (
                    <StatusChip label="Pinned" tone="accent" icon="push_pin" />
                  )}
                  <StatusChip
                    label={audienceLabel(item.audience)}
                    tone={item.audience === 'parents' ? 'primary' : 'neutral'}
                  />
                </div>

                <div className="flex items-center gap-gutter-xs">
                  <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
                    {formatReadableDate(item.created_at)}
                  </span>
                  {item.send_whatsapp && (
                    <button
                      type="button"
                      onClick={() => setShareAnnouncement(item)}
                      className="inline-flex items-center gap-1 min-h-[38px] px-2.5 rounded bg-whatsapp text-on-whatsapp font-label text-label-sm"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        chat
                      </span>
                      <span>WhatsApp</span>
                    </button>
                  )}
                  {canWriteAnnouncements && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleTogglePin(item)}
                        aria-label={item.is_pinned ? 'Unpin elan' : 'Pin elan'}
                        className="inline-flex items-center justify-center w-10 h-10 rounded border border-outline text-on-surface-variant hover:text-primary-ink"
                      >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          push_pin
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        aria-label="Elan delete karein"
                        className="inline-flex items-center justify-center w-10 h-10 rounded border border-outline text-error hover:bg-error-container"
                      >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          delete
                        </span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              <h2 className="font-headline text-headline-sm text-on-surface">{item.title}</h2>
              <p className="font-body text-body-md text-on-surface-variant leading-relaxed">
                {item.message}
              </p>
            </article>
          ))}
        </section>
      )}

      {/* WhatsApp Individual Dispatch Modal */}
      <Modal
        open={Boolean(shareAnnouncement)}
        title="WhatsApp par Elan Bhejein"
        subtitle={shareAnnouncement?.title}
        onClose={() => setShareAnnouncement(null)}
      >
        <div className="flex flex-col gap-gutter-sm">
          <p className="font-body text-body-sm text-on-surface-variant">
            Har walid ya ustad ko alag WhatsApp paigham bhejne ke liye neeche click karein:
          </p>
          <div className="divide-y divide-outline border border-outline rounded-md max-h-72 overflow-y-auto">
            {shareRecipients.map((r) => (
              <div key={r.id} className="p-gutter-sm flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-title text-title-md text-on-surface truncate">{r.name}</p>
                  <span className="font-body text-body-sm text-on-surface-variant tabular-nums">{r.sub}</span>
                </div>
                <a
                  href={r.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 min-h-[40px] px-3 rounded bg-whatsapp text-on-whatsapp font-label text-label-sm shrink-0"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    send
                  </span>
                  <span>Bhejein</span>
                </a>
              </div>
            ))}
          </div>
        </div>
      </Modal>

      {/* Delete Confirm Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        title="Elan Hazaf Karein"
        subtitle={deleteTarget?.title}
        onClose={() => setDeleteTarget(null)}
      >
        <div className="flex flex-col gap-gutter-md">
          <p className="font-body text-body-md text-on-surface">
            Kya aap waqai yeh elan hazaf karna chahte hain?
          </p>
          <div className="flex justify-end gap-gutter-sm">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="min-h-[44px] px-gutter-md rounded-md border border-outline font-label text-label-md"
            >
              Mansookh
            </button>
            <button
              type="button"
              onClick={handleDeleteConfirm}
              className="min-h-[44px] px-gutter-lg rounded-md bg-error text-on-error font-label text-label-md"
            >
              Haan, Hazaf Karein
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
