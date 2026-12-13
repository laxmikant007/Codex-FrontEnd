import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, Loader2, Mail } from 'lucide-react';
import { GOOGLE_CLIENT_ID, getLastMethod, useAuth } from '@/lib/auth';
import { api, ApiError } from '@/lib/api';
import { GLSLHills } from '@/components/ui/GLSLHills';

/* eslint-disable @typescript-eslint/no-explicit-any */
declare global {
  interface Window {
    google?: any;
  }
}

const errText = (e: unknown, fallback: string) => (e instanceof ApiError ? e.message : fallback);

/* ------------------------------------------------------------------ */
/* Left panel: animated product demo                                   */
/* ------------------------------------------------------------------ */

const DEMO: Array<{ q: string; a: string }> = [
  {
    q: 'How do I add a D1 database to my Worker?',
    a: 'Add a d1_databases binding in wrangler.toml, then query it with env.DB.prepare(sql).bind(...).all().',
  },
  {
    q: 'WebSockets or HTTP for live updates?',
    a: 'WebSockets keep one two-way connection open, so the server can push updates the moment they happen.',
  },
  {
    q: 'Why is my TypeScript build failing?',
    a: 'Paste the error and the file. I will point to the exact line and suggest the fix.',
  },
];

/** Types the question, then the answer, holds, and moves to the next pair. */
function TypingDemo() {
  const [pair, setPair] = useState(0);
  const [q, setQ] = useState('');
  const [a, setA] = useState('');
  const [thinking, setThinking] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const { q: fullQ, a: fullA } = DEMO[pair]!;
    if (reduce) {
      setQ(fullQ);
      setA(fullA);
      const t = setTimeout(() => setPair((p) => (p + 1) % DEMO.length), 5000);
      return () => clearTimeout(t);
    }
    let cancelled = false;
    const timers: number[] = [];
    const wait = (ms: number) => new Promise<void>((r) => timers.push(window.setTimeout(r, ms)));
    (async () => {
      setQ('');
      setA('');
      for (let i = 1; i <= fullQ.length && !cancelled; i++) {
        setQ(fullQ.slice(0, i));
        await wait(28);
      }
      setThinking(true);
      await wait(700);
      setThinking(false);
      for (let i = 1; i <= fullA.length && !cancelled; i++) {
        setA(fullA.slice(0, i));
        await wait(14);
      }
      await wait(2600);
      if (!cancelled) setPair((p) => (p + 1) % DEMO.length);
    })();
    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, [pair]);

  return (
    <div
      className="w-full max-w-md rounded-2xl border border-white/10 p-5 text-[13.5px] leading-relaxed shadow-2xl"
      style={{ background: 'rgba(16,16,18,0.55)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)' }}
      aria-hidden
    >
      <div className="mb-4 flex items-center gap-1.5">
        <span className="size-2.5 rounded-full bg-white/15" />
        <span className="size-2.5 rounded-full bg-white/15" />
        <span className="size-2.5 rounded-full bg-white/15" />
      </div>
      <div className="flex min-h-[148px] flex-col gap-3">
        <div className="flex justify-end">
          <div className="max-w-[85%] rounded-2xl rounded-br-md bg-white px-3.5 py-2 text-neutral-900">
            {q}
            <span className={`ml-0.5 inline-block h-3.5 w-px translate-y-0.5 bg-neutral-900 ${q && !a && !thinking ? 'animate-pulse' : 'opacity-0'}`} />
          </div>
        </div>
        {(thinking || a) && (
          <div className="flex justify-start animate-fade-in">
            <div className="max-w-[90%] rounded-2xl rounded-bl-md bg-white/[0.07] px-3.5 py-2 text-white/85">
              {thinking ? (
                <span className="inline-flex gap-1 py-1">
                  <span className="size-1.5 animate-pulse rounded-full bg-white/60" />
                  <span className="size-1.5 animate-pulse rounded-full bg-white/60 [animation-delay:150ms]" />
                  <span className="size-1.5 animate-pulse rounded-full bg-white/60 [animation-delay:300ms]" />
                </span>
              ) : (
                a
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ShowcasePanel() {
  return (
    <aside className="dark relative hidden h-full overflow-hidden bg-[#0a0a0b] text-white lg:flex lg:flex-col">
      <GLSLHills opacity={0.55} speed={0.3} />
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: 'radial-gradient(ellipse 90% 70% at 50% 40%, transparent 20%, #0a0a0b 92%)', zIndex: 1 }}
      />
      <div className="relative z-10 flex h-full flex-col justify-between p-10 xl:p-14">
        <div className="flex items-center gap-2.5">
          <Logo className="size-8" />
          <span className="text-lg font-semibold tracking-tight">Codex</span>
        </div>

        <div className="flex flex-col gap-8">
          <div>
            <h2 className="max-w-md text-[2.6rem] font-semibold leading-[1.08] tracking-[-0.025em]">
              Your AI engineering assistant.
            </h2>
            <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-white/60">
              Ask about code, architecture and debugging. Get clear answers with working examples.
            </p>
          </div>
          <TypingDemo />
        </div>

        <p className="text-xs text-white/40">Free to use · 100 messages a day</p>
      </div>
    </aside>
  );
}

function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-grid place-items-center rounded-lg bg-white text-[#0a0a0b] ${className}`} aria-hidden>
      <svg viewBox="0 0 24 24" className="size-[60%]" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
        <path d="m8 7-5 5 5 5" />
        <path d="m16 7 5 5-5 5" />
      </svg>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Google button                                                        */
/* ------------------------------------------------------------------ */

function GoogleG() {
  return (
    <svg viewBox="0 0 48 48" className="size-[18px]" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

/**
 * Our own "Continue with Google" button, always the same look. Google's real button
 * (which personalises to "Continue as <name>") is rendered invisibly on top of it, so
 * the click still goes through Google's secure popup and returns a verified ID token.
 */
function GoogleButton({ lastUsed, onError }: { lastUsed: boolean; onError: (m: string) => void }) {
  const { signInWithIdToken } = useAuth();
  const wrapRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) {
      setState('failed');
      return;
    }
    let cancelled = false;
    const render = () => {
      if (cancelled || !window.google || !overlayRef.current || !wrapRef.current) return;
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        auto_select: false,
        cancel_on_tap_outside: true,
        callback: async (resp: { credential?: string }) => {
          if (!resp.credential) return;
          setBusy(true);
          try {
            await signInWithIdToken(resp.credential);
          } catch (e) {
            onError(errText(e, 'Google sign-in failed. Please try again.'));
            setBusy(false);
          }
        },
      });
      overlayRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(overlayRef.current, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'rectangular',
        width: Math.min(400, Math.round(wrapRef.current.getBoundingClientRect().width)),
      });
      setState('ready');
    };

    if (window.google?.accounts?.id) {
      render();
    } else {
      let script = document.querySelector<HTMLScriptElement>('script[data-gsi]');
      if (!script) {
        script = document.createElement('script');
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.defer = true;
        script.dataset.gsi = '1';
        document.head.appendChild(script);
      }
      script.addEventListener('load', render);
      script.addEventListener('error', () => !cancelled && setState('failed'));
    }
    return () => {
      cancelled = true;
    };
  }, [signInWithIdToken, onError]);

  return (
    <div ref={wrapRef} className="relative h-11 w-full">
      <button
        type="button"
        tabIndex={state === 'ready' ? -1 : 0}
        onClick={() => onError("Google sign-in couldn't load. Check your connection or use email instead.")}
        className="flex h-11 w-full items-center justify-center gap-3 rounded-lg border border-neutral-300 bg-white text-[15px] font-medium text-neutral-900 shadow-sm transition-colors hover:bg-neutral-50"
      >
        {busy ? <Loader2 className="size-[18px] animate-spin text-neutral-500" /> : <GoogleG />}
        {busy ? 'Signing you in…' : 'Continue with Google'}
        {lastUsed && !busy && (
          <span className="absolute right-3 rounded-full bg-neutral-100 px-2 py-0.5 text-[11px] font-medium text-neutral-500">Last used</span>
        )}
      </button>
      {/* Google's real button, invisible, stretched over ours. */}
      <div
        ref={overlayRef}
        aria-label="Continue with Google"
        className={`absolute inset-0 flex items-center justify-center overflow-hidden rounded-lg ${state === 'ready' && !busy ? '' : 'pointer-events-none'}`}
        style={{ opacity: 0.0001, transform: 'scaleY(1.1)' }}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Email code                                                           */
/* ------------------------------------------------------------------ */

const RESEND_AFTER = 30;

function EmailCodeForm({ lastUsed, onError, onStep }: { lastUsed: boolean; onError: (m: string) => void; onStep: (s: 'email' | 'code') => void }) {
  const { signInWithEmailCode } = useAuth();
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const go = (s: 'email' | 'code') => {
    setStep(s);
    onStep(s);
  };

  const send = async (e?: FormEvent) => {
    e?.preventDefault();
    onError('');
    setBusy(true);
    try {
      await api.auth.emailStart(email.trim());
      setCode('');
      setCooldown(RESEND_AFTER);
      go('code');
      setTimeout(() => codeRef.current?.focus(), 50);
    } catch (err) {
      onError(errText(err, "We couldn't send the code. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  const verify = async (value = code) => {
    if (value.length !== 6 || busy) return;
    onError('');
    setBusy(true);
    try {
      await signInWithEmailCode(email.trim(), value);
    } catch (err) {
      onError(errText(err, 'Sign-in failed. Please try again.'));
      setCode('');
      setBusy(false);
      codeRef.current?.focus();
    }
  };

  if (step === 'email') {
    return (
      <form onSubmit={send} className="flex flex-col gap-3">
        <label htmlFor="login-email" className="text-[13px] font-medium text-neutral-700">
          Email
        </label>
        <input
          id="login-email"
          type="email"
          required
          autoComplete="email"
          inputMode="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="h-11 w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-[15px] text-neutral-900 outline-none transition-shadow placeholder:text-neutral-400 focus:border-neutral-900 focus:ring-4 focus:ring-neutral-900/10"
        />
        <button
          type="submit"
          disabled={busy}
          className="relative flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-neutral-900 text-[15px] font-medium text-white transition-colors hover:bg-neutral-800 disabled:opacity-50"
        >
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Mail className="size-4" />}
          {busy ? 'Sending code…' : 'Continue with email'}
          {lastUsed && !busy && (
            <span className="absolute right-3 rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-medium text-white/80">Last used</span>
          )}
        </button>
      </form>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void verify();
      }}
      className="flex flex-col gap-3 animate-fade-in"
    >
      <p className="text-[14px] leading-relaxed text-neutral-600">
        We sent a 6-digit code to <span className="font-medium text-neutral-900">{email.trim()}</span>. It expires in 10 minutes.
      </p>
      <input
        ref={codeRef}
        aria-label="Sign-in code"
        autoComplete="one-time-code"
        inputMode="numeric"
        pattern="\d{6}"
        maxLength={6}
        placeholder="••••••"
        value={code}
        disabled={busy}
        onChange={(e) => {
          const v = e.target.value.replace(/\D/g, '').slice(0, 6);
          setCode(v);
          if (v.length === 6) void verify(v);
        }}
        className="h-14 w-full rounded-lg border border-neutral-300 bg-white text-center font-mono text-2xl tracking-[0.6em] text-neutral-900 outline-none transition-shadow placeholder:text-neutral-300 focus:border-neutral-900 focus:ring-4 focus:ring-neutral-900/10 disabled:opacity-60"
      />
      <button
        type="submit"
        disabled={busy || code.length !== 6}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-neutral-900 text-[15px] font-medium text-white transition-colors hover:bg-neutral-800 disabled:opacity-50"
      >
        {busy && <Loader2 className="size-4 animate-spin" />}
        {busy ? 'Signing you in…' : 'Sign in'}
      </button>
      <div className="flex items-center justify-between text-[13px]">
        <button type="button" onClick={() => { onError(''); go('email'); }} className="inline-flex items-center gap-1 text-neutral-600 hover:text-neutral-900">
          <ArrowLeft className="size-3.5" /> Use a different email
        </button>
        <button
          type="button"
          disabled={cooldown > 0 || busy}
          onClick={() => void send()}
          className="font-medium text-neutral-900 underline-offset-4 hover:underline disabled:text-neutral-400 disabled:no-underline"
        >
          {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
        </button>
      </div>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                 */
/* ------------------------------------------------------------------ */

export function LoginGate() {
  const [error, setError] = useState('');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const last = getLastMethod();
  const onError = useCallback((m: string) => setError(m), []);

  return (
    <div className="grid h-[100dvh] w-full grid-cols-1 overflow-hidden bg-[#fafaf9] lg:grid-cols-[1.08fr_1fr]">
      <ShowcasePanel />

      <main className="flex h-full items-center justify-center overflow-y-auto px-6 py-8">
        <div className="w-full max-w-[380px]">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <Logo className="size-8 !bg-neutral-900 !text-white" />
            <span className="text-lg font-semibold tracking-tight text-neutral-900">Codex</span>
          </div>

          <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
            {step === 'code' ? 'Check your inbox' : last ? 'Welcome back' : 'Get started'}
          </p>
          <h1 className="mt-2 text-[2rem] font-semibold leading-tight tracking-[-0.02em] text-neutral-900">
            {step === 'code' ? 'Enter your code' : 'Sign in to Codex'}
          </h1>
          {step === 'email' && (
            <p className="mt-2 text-[15px] leading-relaxed text-neutral-600">
              New here? Signing in creates your account. No password needed.
            </p>
          )}

          <div className="mt-8 flex flex-col gap-5">
            {step === 'email' && (
              <>
                <GoogleButton lastUsed={last === 'google'} onError={onError} />
                <div className="flex items-center gap-3 text-[12px] text-neutral-400">
                  <span className="h-px flex-1 bg-neutral-200" />
                  or
                  <span className="h-px flex-1 bg-neutral-200" />
                </div>
              </>
            )}
            <EmailCodeForm lastUsed={last === 'email'} onError={onError} onStep={setStep} />
            <p role="alert" aria-live="polite" className={`min-h-[20px] text-[13px] text-red-600 ${error ? '' : 'invisible'}`}>
              {error || ' '}
            </p>
          </div>

          <p className="mt-4 text-[12px] leading-relaxed text-neutral-500">
            By continuing you agree to use Codex responsibly. We only use your email to sign you in.
          </p>
        </div>
      </main>
    </div>
  );
}
