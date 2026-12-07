import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';
import { LogoMark } from '../components/ui/LogoMark';

export function InitialAdminSetupPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setMessage(null);
    const supabase = getSupabaseClient();
    if (!isSupabaseConfigured() || !supabase) {
      setError('Database abhi configure nahi hai. Kuch dair baad dobara koshish karein.');
      return;
    }
    setBusy(true);
    try {
      const { data, error: invokeError } = await supabase.functions.invoke('bootstrap-admin', {
        body: { full_name: fullName.trim(), email: email.trim(), token: token.trim(), password },
      });
      if (invokeError) throw new Error(invokeError.message || 'Admin setup request fail ho gayi.');
      if (data?.error) throw new Error(data.error);
      setMessage(data?.message || 'Admin invitation email bhej di gayi hai.');
      setFullName('');
      setEmail('');
      setToken('');
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Admin setup complete nahi ho saka.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="min-h-screen bg-background flex items-center justify-center p-gutter-md">
      <section className="w-full max-w-lg bg-surface border border-outline rounded-xl p-gutter-lg md:p-gutter-xl noor-shadow-card flex flex-col gap-gutter-md">
        <div className="flex flex-col items-center text-center gap-2">
          <div className="w-16 h-16 rounded-lg overflow-hidden border border-outline">
            <LogoMark variant="emerald" sizeClass="w-full h-full border-0 rounded-none" alt="Markazi Eidgah Sharif" />
          </div>
          <h1 className="font-headline text-headline-md text-primary-ink">Pehla Admin Account</h1>
          <p className="font-body text-body-sm text-on-surface-variant">Sirf Markazi Eid Gha ke initial administrator ke liye</p>
        </div>

        {error && <div role="alert" className="rounded-md bg-error-container text-on-error-container p-gutter-sm text-body-sm">{error}</div>}
        {message && <div role="status" className="rounded-md bg-success-container text-on-success-container p-gutter-sm text-body-sm">{message}</div>}

        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-on-surface">Aap ka poora naam</span>
            <input required maxLength={120} value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" className="min-h-[46px] px-gutter-md rounded-md bg-surface border border-outline text-on-surface" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-on-surface">Admin email</span>
            <input required type="email" maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className="min-h-[46px] px-gutter-md rounded-md bg-surface border border-outline text-on-surface" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-on-surface">Password (kam az kam 10 characters)</span>
            <input required type="password" minLength={10} maxLength={128} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" className="min-h-[46px] px-gutter-md rounded-md bg-surface border border-outline text-on-surface" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-on-surface">One-time setup code</span>
            <input required value={token} onChange={(e) => setToken(e.target.value)} autoComplete="off" spellCheck={false} className="min-h-[46px] px-gutter-md rounded-md bg-surface border border-outline text-on-surface font-mono text-body-sm" />
          </label>
          <button type="submit" disabled={busy} className="min-h-[48px] rounded-md bg-primary text-on-primary font-label text-label-lg disabled:opacity-60">
            {busy ? 'Setup ho raha hai...' : 'Admin invitation bhejein'}
          </button>
        </form>

        <p className="text-body-xs text-on-surface-variant text-center">Account isi waqt create ho jayega. Apne email aur banaye hue password se login karein.</p>
        <Link to="/login" className="text-center text-primary-ink font-label text-label-md hover:underline">Login page par wapas jayein</Link>
      </section>
    </main>
  );
}
