import { AlertTriangle, ArrowLeft, Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useAdminAuth } from '../../context/AdminAuthContext';

interface AdminLoginPageProps {
  onLoginSuccess: () => void;
}

export function AdminLoginPage({ onLoginSuccess }: AdminLoginPageProps) {
  const { isConfigured, authError, clearAuthError, signInAdmin } = useAdminAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const displayedError = localError || authError;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearAuthError();

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setLocalError('Enter a valid administrator email address.');
      return;
    }
    if (!password) {
      setLocalError('Enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await signInAdmin(trimmedEmail, password);
      if (!result.ok) {
        setLocalError(result.message);
        setPassword('');
        return;
      }
      setPassword('');
      onLoginSuccess();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-[100svh] flex-col justify-between bg-[#07080B] text-[#ECEEF4]">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_62%_46%_at_50%_0%,rgba(142,176,232,0.1)_0%,transparent_65%),radial-gradient(ellipse_48%_36%_at_85%_95%,rgba(117,47,66,0.14)_0%,transparent_68%)]"
      />

      <header className="relative z-10 mx-auto flex w-full max-w-[1440px] items-center justify-between px-5 py-6 sm:px-8">
        <a
          href="/"
          className="inline-flex min-h-[40px] items-center gap-2 text-[11px] tracking-[0.2em] text-[#9BA4B8] uppercase transition-colors hover:text-[#F5F7FA]"
        >
          <ArrowLeft size={14} strokeWidth={1.6} />
          <span>Storefront</span>
        </a>
        <div className="inline-flex items-center gap-2 font-mono-archive text-[10px] tracking-[0.22em] text-[#9BA4B8] uppercase">
          <Lock size={12} strokeWidth={1.6} className="text-[#C8CDD6]" />
          <span>Restricted Access</span>
        </div>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center px-5 py-8 sm:px-6">
        <div className="border border-[#B8C4DA]/20 bg-[#0D0F15]/95 p-7 shadow-[0_28px_64px_-24px_rgba(0,0,0,0.9)] sm:p-9">
          <div className="mb-7 border-b border-[#B8C4DA]/14 pb-6">
            <p className="inline-flex items-center gap-1.5 font-mono-archive text-[10px] tracking-[0.24em] text-[#8EB0E8] uppercase">
              <ShieldCheck size={13} strokeWidth={1.6} />
              <span>NYXDRIP Admin</span>
            </p>
            <h1 className="font-display mt-2.5 text-3xl font-normal tracking-[0.06em] text-[#F5F7FA]">
              Administrator Sign In
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-[#9BA4B8]">
              Access is verified strictly against server-side administrator roles in Supabase.
            </p>
          </div>

          {!isConfigured ? (
            <div
              role="status"
              className="mb-6 flex items-start gap-2.5 border border-[#8C6D3F]/65 bg-[#2A2112]/45 px-3.5 py-3 text-xs leading-relaxed text-[#EEDFC2]"
            >
              <AlertTriangle size={15} strokeWidth={1.7} className="mt-0.5 shrink-0 text-[#E6C98F]" />
              <div>
                <p className="font-medium text-[#F5E8CE]">Supabase Not Configured</p>
                <p className="mt-1 text-[11.5px] text-[#E6D4B2]">
                  Set <span className="font-mono-archive">VITE_SUPABASE_URL</span> and{' '}
                  <span className="font-mono-archive">VITE_SUPABASE_PUBLISHABLE_KEY</span> in your
                  environment before administrator sign-in can be used.
                </p>
              </div>
            </div>
          ) : (
            <div
              role="status"
              className="mb-6 border border-[#B8C4DA]/20 bg-[#12151E]/90 px-3.5 py-3 text-[11.5px] leading-relaxed text-[#B6BECF]"
            >
              <p className="font-medium text-[#ECEEF4]">Admin Account Provisioning Notice</p>
              <p className="mt-1">
                If Supabase Auth is temporarily blocked by usage quota or the authorized admin
                account has not been created yet, sign-in will become active automatically once
                quota is restored and your account is granted{' '}
                <span className="font-mono-archive text-[#DCE2EE]">role = &apos;admin&apos;</span>{' '}
                in <span className="font-mono-archive text-[#DCE2EE]">public.profiles</span>.
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <label className="block">
              <span className="mb-1.5 block text-[11px] tracking-[0.16em] text-[#A2ACC0] uppercase">
                Administrator Email
              </span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="username"
                disabled={submitting || !isConfigured}
                placeholder="admin@domain.com"
                className="min-h-[46px] w-full border border-[#343844] bg-[#08090D] px-3.5 text-sm text-[#F5F7FA] placeholder:text-[#666E80] focus:border-[#C8CDD6] focus:outline-none disabled:cursor-not-allowed disabled:opacity-55"
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-[11px] tracking-[0.16em] text-[#A2ACC0] uppercase">
                Password
              </span>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  disabled={submitting || !isConfigured}
                  placeholder="Enter password"
                  className="min-h-[46px] w-full border border-[#343844] bg-[#08090D] pr-11 pl-3.5 text-sm text-[#F5F7FA] placeholder:text-[#666E80] focus:border-[#C8CDD6] focus:outline-none disabled:cursor-not-allowed disabled:opacity-55"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  disabled={submitting || !isConfigured}
                  className="absolute inset-y-0 right-0 flex w-11 cursor-pointer items-center justify-center text-[#8C95A8] transition-colors hover:text-[#F5F7FA] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {showPassword ? <EyeOff size={15} strokeWidth={1.6} /> : <Eye size={15} strokeWidth={1.6} />}
                </button>
              </div>
            </label>

            {displayedError && (
              <div
                role="alert"
                className="border border-[#752F42] bg-[#461C28]/35 px-3.5 py-2.5 text-xs leading-relaxed text-[#F5DCE2]"
              >
                {displayedError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !isConfigured}
              className="mt-2 inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center border border-[#E8EBF0] bg-[#E8EBF0] text-xs font-semibold tracking-[0.2em] text-[#090A0D] uppercase transition-colors hover:bg-[#1E2534] hover:text-[#FFFFFF] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {submitting ? 'Verifying Credentials…' : 'Sign In to Admin'}
            </button>
          </form>

          <p className="mt-6 border-t border-[#B8C4DA]/12 pt-5 text-[11px] leading-relaxed text-[#7E8799]">
            Administrator accounts are provisioned strictly through Supabase Auth and the{' '}
            <span className="font-mono-archive text-[#A8B2C6]">public.profiles</span> database role.
          </p>
        </div>
      </main>

      <footer className="relative z-10 mx-auto w-full max-w-[1440px] px-5 py-6 text-center font-mono-archive text-[10px] tracking-[0.18em] text-[#666E80] uppercase sm:px-8">
        NYXDRIPSTORE · Phase 1 Secure Admin Foundation
      </footer>
    </div>
  );
}
