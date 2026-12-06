export interface WhatsAppTemplateVars {
  father?: string;
  student?: string;
  class?: string;
  date?: string;
  month?: string;
  amount?: string | number;
  madrasa?: string;
  // Support Urdu aliases used in Settings UI too
  walid?: string;
  naam?: string;
  mahina?: string;
  raqam?: string | number;
}

export function normalizePhoneForWhatsApp(rawPhone: string, countryCode = '92'): string {
  const cc = (countryCode || '92').replace(/\D/g, '') || '92';
  let digits = (rawPhone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  if (digits.startsWith('0')) {
    digits = cc + digits.slice(1);
  }
  return digits;
}

export function interpolateMessageTemplate(template: string, vars: WhatsAppTemplateVars): string {
  const map: Record<string, string> = {
    father: String(vars.father ?? vars.walid ?? ''),
    walid: String(vars.walid ?? vars.father ?? ''),
    student: String(vars.student ?? vars.naam ?? ''),
    naam: String(vars.naam ?? vars.student ?? ''),
    class: String(vars.class ?? ''),
    date: String(vars.date ?? ''),
    month: String(vars.month ?? vars.mahina ?? ''),
    mahina: String(vars.mahina ?? vars.month ?? ''),
    amount: String(vars.amount ?? vars.raqam ?? ''),
    raqam: String(vars.raqam ?? vars.amount ?? ''),
    madrasa: String(vars.madrasa ?? ''),
  };

  return template.replace(/\{([a-zA-Z_]+)\}/g, (_, key: string) => {
    const lower = key.toLowerCase();
    return lower in map ? map[lower] : `{${key}}`;
  });
}

export function buildWhatsAppUrl(
  rawPhone: string,
  message: string,
  countryCode = '92',
): string {
  const normalized = normalizePhoneForWhatsApp(rawPhone, countryCode);
  if (!normalized) return '#';
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${normalized}?text=${encoded}`;
}

export function buildTelUrl(rawPhone: string): string {
  const cleaned = (rawPhone || '').replace(/[^\d+]/g, '');
  return cleaned ? `tel:${cleaned}` : '#';
}
