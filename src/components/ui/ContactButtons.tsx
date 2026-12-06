import { buildTelUrl, buildWhatsAppUrl } from '../../utils/whatsapp';
import type { ContactMethod } from '../../types/database';

interface ContactButtonsProps {
  phone: string;
  studentName: string;
  whatsappEnabled?: boolean;
  whatsappMessage: string;
  countryCode?: string;
  whatsappLabel?: string;
  compact?: boolean;
  onContact?: (method: ContactMethod) => void;
}

export function ContactButtons({
  phone,
  studentName,
  whatsappEnabled = true,
  whatsappMessage,
  countryCode = '92',
  whatsappLabel = 'WhatsApp',
  compact = false,
  onContact,
}: ContactButtonsProps) {
  const telUrl = buildTelUrl(phone);
  const waUrl = buildWhatsAppUrl(phone, whatsappMessage, countryCode);

  return (
    <div className="flex items-center gap-gutter-xs shrink-0">
      <a
        href={telUrl}
        onClick={() => onContact?.('call')}
        aria-label={`Call ${studentName} guardian`}
        className={`inline-flex items-center justify-center gap-1 min-h-[44px] ${
          compact ? 'px-3' : 'px-gutter-md'
        } rounded-md bg-surface text-on-surface border border-outline hover:bg-surface-variant transition-colors duration-150 font-label text-label-md whitespace-nowrap shrink-0`}
      >
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
          call
        </span>
        <span>Call</span>
      </a>

      {whatsappEnabled ? (
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => onContact?.('whatsapp')}
          aria-label={`${whatsappLabel} ${studentName} guardian`}
          className={`inline-flex items-center justify-center gap-1 min-h-[44px] ${
            compact ? 'px-3' : 'px-gutter-md'
          } rounded-md bg-whatsapp text-on-whatsapp hover:opacity-90 transition-opacity duration-150 font-label text-label-md whitespace-nowrap shrink-0`}
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            chat
          </span>
          <span>{whatsappLabel}</span>
        </a>
      ) : (
        <span
          title="Is number par WhatsApp faal nahi"
          className="inline-flex items-center justify-center gap-1 min-h-[44px] px-3 rounded-md bg-surface-variant text-on-surface-variant border border-outline font-label text-label-sm whitespace-nowrap shrink-0 opacity-70"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            speaker_notes_off
          </span>
          <span>No WA</span>
        </span>
      )}
    </div>
  );
}
