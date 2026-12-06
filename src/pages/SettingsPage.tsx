import { useEffect, useRef, useState } from 'react';
import { useMadrasaData, useInvalidateMadrasa } from '../hooks/useMadrasaData';
import { getRoleUrduLabel } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { madrasaApi } from '../services/api';
import { PageHeader } from '../components/ui/PageHeader';
import { LoadingState } from '../components/ui/LoadingState';
import { LogoMark } from '../components/ui/LogoMark';
import { Modal } from '../components/ui/Modal';
import { PWAInstallButton } from '../components/ui/PWAInstallButton';
import { formatReadableDate } from '../utils/date';
import type { AppRole, LanguageCode, MadrasaDatabase, ThemeMode } from '../types/database';

const DEFAULT_LOGO_PATH = '/logo/logo-full-color.png';

export function SettingsPage() {
  const { data, isLoading } = useMadrasaData();
  const invalidate = useInvalidateMadrasa();
  const { showToast } = useToast();

  const [madrasaName, setMadrasaName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [logoUrl, setLogoUrl] = useState(DEFAULT_LOGO_PATH);
  const [countryCode, setCountryCode] = useState('92');
  const [waAbsentTemplate, setWaAbsentTemplate] = useState('');
  const [waFeeTemplate, setWaFeeTemplate] = useState('');
  const [language, setLanguage] = useState<LanguageCode>('ur');
  const [theme, setTheme] = useState<ThemeMode>('light');
  const [savingSettings, setSavingSettings] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const [newUserOpen, setNewUserOpen] = useState(false);
  const [uName, setUName] = useState('');
  const [uEmail, setUEmail] = useState('');
  const [uRole, setURole] = useState<AppRole>('teacher');
  const [invitingUser, setInvitingUser] = useState(false);

  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const restoreInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!data) return;
    const s = data.madrasa_settings;
    setMadrasaName(s.madrasa_name);
    setAddress(s.address);
    setPhone(s.phone);
    setLogoUrl(s.logo_url || DEFAULT_LOGO_PATH);
    setCountryCode(s.country_code);
    setWaAbsentTemplate(s.wa_absent_template);
    setWaFeeTemplate(s.wa_fee_template);
    setLanguage(s.language);
    setTheme(s.theme);
  }, [data]);

  const handleSaveSettings = async (patch?: Partial<MadrasaDatabase['madrasa_settings']>) => {
    setSavingSettings(true);
    try {
      await madrasaApi.updateSettings(
        patch || {
          madrasa_name: madrasaName.trim() || 'Markazi Eidgah Sharif',
          address: address.trim(),
          phone: phone.trim(),
          logo_url: logoUrl.trim() || DEFAULT_LOGO_PATH,
          country_code: countryCode.trim() || '92',
          wa_absent_template: waAbsentTemplate,
          wa_fee_template: waFeeTemplate,
          language,
          theme,
        },
      );
      await invalidate();
      showToast('Settings mahfooz ho gayeen.');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Settings save karne mein masla aaya.', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleLogoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    try {
      const publicUrl = await madrasaApi.uploadMadrasaLogo(file);
      setLogoUrl(publicUrl);
      await handleSaveSettings({ logo_url: publicUrl });
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Logo upload nahi ho saka.', 'error');
    } finally {
      setUploadingLogo(false);
      e.target.value = '';
    }
  };

  const handleThemeToggle = async (nextTheme: ThemeMode) => {
    setTheme(nextTheme);
    if (nextTheme === 'dark') document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
    await handleSaveSettings({ theme: nextTheme });
  };

  const handleLanguageToggle = async (nextLang: LanguageCode) => {
    setLanguage(nextLang);
    await handleSaveSettings({ language: nextLang });
  };

  const handleRoleChange = async (userId: string, nextRole: AppRole) => {
    try {
      await madrasaApi.updateUser(userId, { role: nextRole });
      await invalidate();
      showToast('User ka kirdar tabdeel ho gaya.');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Role update nahi ho saka.', 'error');
    }
  };

  const handleToggleUserActive = async (userId: string, currentActive: boolean) => {
    try {
      await madrasaApi.updateUser(userId, { is_active: !currentActive });
      await invalidate();
      showToast(!currentActive ? 'User faal kar diya gaya.' : 'User ghair faal kar diya gaya.');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Status update nahi ho saka.', 'error');
    }
  };

  const handleInviteUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uName.trim() || !uEmail.trim()) {
      showToast('Naam aur email zaroori hai.', 'error');
      return;
    }
    setInvitingUser(true);
    try {
      const res = await madrasaApi.inviteUser({
        full_name: uName.trim(),
        email: uEmail.trim(),
        role: uRole,
      });
      await invalidate();
      setUName('');
      setUEmail('');
      setNewUserOpen(false);
      showToast(res.message);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'User invite nahi ho saka.', 'error');
    } finally {
      setInvitingUser(false);
    }
  };

  const handleExportBackup = async () => {
    try {
      const snapshot = await madrasaApi.exportBackup();
      const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `noor-madrasa-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Backup file download ho gayi.');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Backup export fail ho gaya.', 'error');
    }
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as MadrasaDatabase;
      await madrasaApi.restoreBackup(parsed);
      await invalidate();
      showToast('Backup kamyabi se restore ho gaya.');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Backup file durust nahi hai.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  if (isLoading || !data) return <LoadingState message="Settings load ho rahi hain..." />;

  return (
    <div className="flex flex-col gap-gutter-lg">
      <PageHeader urduTitle="ترتیبات" subtitle="Madrasa Settings (Sirf Mohtamim)" />

      {/* 1. Madrasa Profile */}
      <section className="bg-surface rounded-lg border border-outline p-gutter-md md:p-gutter-lg noor-shadow-card flex flex-col gap-gutter-md">
        <h2 className="font-headline text-headline-sm text-primary-ink border-b border-outline pb-gutter-xs">
          Madrasa Profile
        </h2>

        <div className="flex flex-wrap items-center gap-gutter-md">
          <LogoMark variant="full" customSrc={logoUrl} sizeClass="w-16 h-16" alt="Madrasa Logo" />
          <div className="flex flex-wrap items-center gap-gutter-xs">
            <input
              ref={logoInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleLogoFileChange}
            />
            <button
              type="button"
              disabled={uploadingLogo}
              onClick={() => logoInputRef.current?.click()}
              className="min-h-[44px] px-gutter-md rounded-md bg-primary-container text-primary-ink border border-primary-ink/25 font-label text-label-md"
            >
              {uploadingLogo ? 'Upload ho raha hai...' : 'Logo Badlein'}
            </button>
            <button
              type="button"
              onClick={() => {
                setLogoUrl(DEFAULT_LOGO_PATH);
                void handleSaveSettings({ logo_url: DEFAULT_LOGO_PATH });
              }}
              className="min-h-[44px] px-gutter-md rounded-md border border-outline text-on-surface-variant font-label text-label-sm"
            >
              Default Logo
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-sm">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-on-surface-variant">Madrasa ka Naam</span>
            <input
              type="text"
              value={madrasaName}
              onChange={(e) => setMadrasaName(e.target.value)}
              className="min-h-[44px] px-gutter-md rounded bg-surface text-on-surface border border-outline font-body text-body-md"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-on-surface-variant">Pata (Address)</span>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="min-h-[44px] px-gutter-md rounded bg-surface text-on-surface border border-outline font-body text-body-md"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-on-surface-variant">Phone</span>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="min-h-[44px] px-gutter-md rounded bg-surface text-on-surface border border-outline font-body text-body-md tabular-nums"
            />
          </label>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            disabled={savingSettings}
            onClick={() => void handleSaveSettings()}
            className="min-h-[44px] px-gutter-lg rounded-md bg-primary text-on-primary hover:bg-primary-dark font-label text-label-md"
          >
            {savingSettings ? 'Save ho raha hai...' : 'Profile & Templates Save Karein'}
          </button>
        </div>
      </section>

      {/* 2. Users & Roles */}
      <section className="bg-surface rounded-lg border border-outline p-gutter-md md:p-gutter-lg noor-shadow-card flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between border-b border-outline pb-gutter-xs">
          <h2 className="font-headline text-headline-sm text-primary-ink">Users & Roles</h2>
          <button
            type="button"
            onClick={() => setNewUserOpen(true)}
            className="inline-flex items-center gap-1 min-h-[40px] px-gutter-md rounded-md bg-accent text-on-accent font-label text-label-sm"
          >
            <span className="material-symbols-outlined text-[16px]">person_add</span>
            <span>Naya User Invite Karein</span>
          </button>
        </div>

        <div className="divide-y divide-outline">
          {data.profiles.map((p) => (
            <div key={p.id} className="py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm">
              <div className="min-w-0">
                <p className="font-title text-title-md text-on-surface">{p.full_name}</p>
                <span className="font-body text-body-sm text-on-surface-variant">
                  {getRoleUrduLabel(p.role)}
                  {p.phone ? ` • ${p.phone}` : ''}
                </span>
              </div>

              <div className="flex items-center gap-gutter-xs">
                <select
                  aria-label={`Role for ${p.full_name}`}
                  value={p.role}
                  onChange={(e) => void handleRoleChange(p.id, e.target.value as AppRole)}
                  className="min-h-[40px] px-2 rounded bg-surface text-on-surface border border-outline font-label text-label-sm"
                >
                  <option value="admin">Mohtamim (Admin)</option>
                  <option value="teacher">Ustad (Teacher)</option>
                  <option value="accountant">Muhasib (Accountant)</option>
                </select>
                <button
                  type="button"
                  onClick={() => void handleToggleUserActive(p.id, p.is_active)}
                  className={`min-h-[40px] px-3 rounded font-label text-label-sm border ${
                    p.is_active
                      ? 'bg-success-container text-on-success-container border-success/20'
                      : 'bg-error-container text-on-error-container border-error/20'
                  }`}
                >
                  {p.is_active ? 'Faal (Active)' : 'Band (Inactive)'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. WhatsApp Templates */}
      <section className="bg-surface rounded-lg border border-outline p-gutter-md md:p-gutter-lg noor-shadow-card flex flex-col gap-gutter-md">
        <h2 className="font-headline text-headline-sm text-primary-ink border-b border-outline pb-gutter-xs">
          WhatsApp Templates
        </h2>

        <label className="flex flex-col gap-1 max-w-xs">
          <span className="font-label text-label-sm text-on-surface-variant">Country Code</span>
          <input
            type="text"
            value={countryCode}
            onChange={(e) => setCountryCode(e.target.value)}
            className="min-h-[44px] px-gutter-md rounded bg-surface text-on-surface border border-outline font-body text-body-md tabular-nums"
          />
        </label>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-on-surface-variant">
              Ghair Hazri Template ({'{father}, {student}, {class}, {date}, {madrasa}'})
            </span>
            <textarea
              rows={3}
              value={waAbsentTemplate}
              onChange={(e) => setWaAbsentTemplate(e.target.value)}
              className="px-gutter-md py-gutter-sm rounded bg-surface text-on-surface border border-outline font-body text-body-sm"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-on-surface-variant">
              Fees Yaad-dahani Template ({'{father}, {student}, {month}, {amount}, {madrasa}'})
            </span>
            <textarea
              rows={3}
              value={waFeeTemplate}
              onChange={(e) => setWaFeeTemplate(e.target.value)}
              className="px-gutter-md py-gutter-sm rounded bg-surface text-on-surface border border-outline font-body text-body-sm"
            />
          </label>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            disabled={savingSettings}
            onClick={() => void handleSaveSettings()}
            className="min-h-[44px] px-gutter-lg rounded-md bg-primary text-on-primary hover:bg-primary-dark font-label text-label-md"
          >
            Templates Save Karein
          </button>
        </div>
      </section>

      {/* 4. Backup & Preferences */}
      <section className="bg-surface rounded-lg border border-outline p-gutter-md md:p-gutter-lg noor-shadow-card flex flex-col gap-gutter-md">
        <h2 className="font-headline text-headline-sm text-primary-ink border-b border-outline pb-gutter-xs">
          Backup & Preferences
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          <div className="flex items-center justify-between gap-2 p-gutter-sm rounded-md bg-surface-variant/50 border border-outline">
            <span className="font-label text-label-md text-on-surface">Zaban (Language)</span>
            <div className="inline-flex rounded-md bg-surface border border-outline p-1">
              <button
                type="button"
                onClick={() => void handleLanguageToggle('ur')}
                className={`min-h-[36px] px-3 rounded-sm font-label text-label-sm ${
                  language === 'ur' ? 'bg-primary text-on-primary' : 'text-on-surface'
                }`}
              >
                Urdu
              </button>
              <button
                type="button"
                onClick={() => void handleLanguageToggle('en')}
                className={`min-h-[36px] px-3 rounded-sm font-label text-label-sm ${
                  language === 'en' ? 'bg-primary text-on-primary' : 'text-on-surface'
                }`}
              >
                English
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 p-gutter-sm rounded-md bg-surface-variant/50 border border-outline">
            <span className="font-label text-label-md text-on-surface">Theme (Rang)</span>
            <div className="inline-flex rounded-md bg-surface border border-outline p-1">
              <button
                type="button"
                onClick={() => void handleThemeToggle('light')}
                className={`min-h-[36px] px-3 rounded-sm font-label text-label-sm ${
                  theme === 'light' ? 'bg-primary text-on-primary' : 'text-on-surface'
                }`}
              >
                Light
              </button>
              <button
                type="button"
                onClick={() => void handleThemeToggle('dark')}
                className={`min-h-[36px] px-3 rounded-sm font-label text-label-sm ${
                  theme === 'dark' ? 'bg-primary text-on-primary' : 'text-on-surface'
                }`}
              >
                Dark
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-gutter-sm p-gutter-sm rounded-md bg-surface-variant/50 border border-outline">
          <div className="flex flex-col gap-0.5">
            <span className="font-label text-label-md text-on-surface">App Install (PWA)</span>
            <span className="font-body text-body-sm text-on-surface-variant">
              Mobile ya desktop home screen par install karein
            </span>
          </div>
          <PWAInstallButton variant="settings" />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-xs">
          <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
            Aakhri Update:{' '}
            {data.madrasa_settings.updated_at
              ? formatReadableDate(data.madrasa_settings.updated_at)
              : 'Abhi tak nahi hua'}
          </span>

          <div className="flex flex-wrap items-center gap-gutter-xs">
            <button
              type="button"
              onClick={() => void handleExportBackup()}
              className="inline-flex items-center gap-1 min-h-[44px] px-gutter-md rounded-md bg-primary text-on-primary hover:bg-primary-dark font-label text-label-md"
            >
              <span className="material-symbols-outlined text-[18px]">download</span>
              <span>Backup Karein</span>
            </button>
            <input
              ref={restoreInputRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={handleRestoreFile}
            />
            <button
              type="button"
              onClick={() => restoreInputRef.current?.click()}
              className="inline-flex items-center gap-1 min-h-[44px] px-gutter-md rounded-md border border-primary-ink text-primary-ink hover:bg-primary-container font-label text-label-md"
            >
              <span className="material-symbols-outlined text-[18px]">upload</span>
              <span>Restore Karein</span>
            </button>
          </div>
        </div>
      </section>

      {/* Invite User Modal (No password field — Supabase invite link) */}
      <Modal
        open={newUserOpen}
        title="Naya User Invite Karein"
        subtitle="Staff member ko email invite bhejein (password woh khud set karega)"
        onClose={() => setNewUserOpen(false)}
      >
        <form onSubmit={handleInviteUser} className="flex flex-col gap-gutter-md">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Mukammal Naam</span>
            <input
              type="text"
              required
              value={uName}
              onChange={(e) => setUName(e.target.value)}
              className="min-h-[44px] px-gutter-md rounded bg-surface text-on-surface border border-outline font-body text-body-md"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Email</span>
            <input
              type="email"
              required
              value={uEmail}
              onChange={(e) => setUEmail(e.target.value)}
              className="min-h-[44px] px-gutter-md rounded bg-surface text-on-surface border border-outline font-body text-body-md"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Kirdar (Role)</span>
            <select
              value={uRole}
              onChange={(e) => setURole(e.target.value as AppRole)}
              className="min-h-[44px] px-gutter-sm rounded bg-surface text-on-surface border border-outline font-body text-body-md"
            >
              <option value="teacher">Ustad (Teacher)</option>
              <option value="accountant">Muhasib (Accountant)</option>
              <option value="admin">Mohtamim (Admin)</option>
            </select>
          </label>
          <div className="flex justify-end gap-gutter-sm pt-gutter-xs">
            <button
              type="button"
              onClick={() => setNewUserOpen(false)}
              className="min-h-[44px] px-gutter-md rounded-md border border-outline font-label text-label-md"
            >
              Mansookh
            </button>
            <button
              type="submit"
              disabled={invitingUser}
              className="min-h-[44px] px-gutter-lg rounded-md bg-primary text-on-primary font-label text-label-md"
            >
              {invitingUser ? 'Invite bhej rahe hain...' : 'Invite Bhejein'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
