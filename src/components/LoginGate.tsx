import { useEffect, useRef, useState } from 'react';
import { GOOGLE_CLIENT_ID, useAuth } from '@/lib/auth';
import { GLSLHills } from '@/components/ui/GLSLHills';

/* eslint-disable @typescript-eslint/no-explicit-any */
declare global {
  interface Window {
    google?: any;
  }
}

const DEMO: Array<{ role: 'user' | 'assistant'; text: string }> = [
  { role: 'user', text: 'How do I build a Cloudflare Worker with a D1 database?' },
  { role: 'assistant', text: 'Add a D1 binding in wrangler.toml, then query with `env.DB.prepare(...).bind(...).all()`. Want the full setup?' },
  { role: 'user', text: 'Explain WebSockets vs HTTP.' },
  { role: 'assistant', text: 'HTTP is request→response; WebSockets keep one persistent two-way channel — ideal for live, low-latency updates.' },
];

const CHIPS = ['Build a Cloudflare Worker', 'Explain WebSockets', 'Debug TypeScript', 'Design a backend'];

/** Animated faux chat that reveals the scripted exchange and loops. */
function ChatDemo() {
  const [step, setStep] = useState(1);
  useEffect(() => {
    const id = setInterval(() => setStep((s) => (s >= DEMO.length ? 1 : s + 1)), 1900);
    return () => clearInterval(id);
  }, []);
  return (
    <div
      className="w-full max-w-md rounded-2xl border border-border/60 p-4 space-y-3 text-sm"
      style={{ background: 'rgba(255,255,255,0.045)', backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)' }}
    >
      {DEMO.slice(0, step).map((m, i) => (
        <div key={i} className={`flex animate-fade-in ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
          <div
            className={`max-w-[85%] rounded-2xl px-3.5 py-2 leading-snug ${
              m.role === 'user' ? 'bg-foreground text-background' : 'bg-white/8 text-foreground/90'
            }`}
          >
            {m.text}
          </div>
        </div>
      ))}
    </div>
  );
}

export function LoginGate() {
  const { signInWithIdToken } = useAuth();
  const btnRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const init = () => {
      if (!window.google || !btnRef.current) return;
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async (resp: { credential?: string }) => {
          if (resp.credential) {
            try {
              await signInWithIdToken(resp.credential);
            } catch {
              /* gate stays; retry */
            }
          }
        },
      });
      window.google.accounts.id.renderButton(btnRef.current, {
        theme: 'filled_black',
        size: 'large',
        text: 'continue_with',
        shape: 'pill',
      });
      setReady(true);
    };
    if (window.google) {
      init();
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = init;
    document.head.appendChild(script);
  }, [signInWithIdToken]);

  const getStarted = () => {
    try {
      window.google?.accounts.id.prompt();
    } catch {
      /* fall back to the rendered button below */
    }
  };

  return (
    <div className="dark relative min-h-screen w-full overflow-hidden bg-background text-foreground select-none">
      <GLSLHills opacity={0.6} speed={0.35} />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: 'radial-gradient(ellipse 85% 75% at 50% 45%, transparent 25%, var(--background) 88%)', zIndex: 1 }}
      />

      <div className="relative z-10 flex min-h-screen flex-col items-center justify-center gap-8 px-4 py-10">
        {/* Hero */}
        <div className="text-center">
          <h1
            className="text-5xl sm:text-6xl font-bold tracking-tight text-foreground"
            style={{ textShadow: '0 0 40px rgba(255,255,255,0.12), 0 2px 8px rgba(0,0,0,0.6)', letterSpacing: '-0.02em' }}
          >
            Codex
          </h1>
          <p className="mt-3 text-muted-foreground text-base sm:text-lg tracking-wide">
            Your AI engineering assistant
          </p>
        </div>

        {/* Animated chat demo */}
        <ChatDemo />

        {/* Feature chips */}
        <div className="flex flex-wrap justify-center gap-2 max-w-lg">
          {CHIPS.map((c) => (
            <span
              key={c}
              className="rounded-full border border-border/60 px-3 py-1.5 text-xs text-foreground/70"
              style={{ background: 'rgba(255,255,255,0.04)', backdropFilter: 'blur(10px)' }}
            >
              {c}
            </span>
          ))}
        </div>

        {/* CTA */}
        <div className="flex flex-col items-center gap-3">
          <button
            onClick={getStarted}
            className="rounded-full bg-foreground px-8 py-3 text-base font-semibold text-background shadow-lg transition-transform hover:scale-[1.03] active:scale-95"
          >
            Get started — it's free
          </button>
          <div className={ready ? 'opacity-100 transition-opacity' : 'opacity-0'}>
            <div ref={btnRef} />
          </div>
          <p className="text-xs text-muted-foreground">Sign in with Google · no credit card</p>
        </div>
      </div>
    </div>
  );
}
