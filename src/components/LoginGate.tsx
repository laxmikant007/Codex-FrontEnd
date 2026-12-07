import { useEffect, useRef } from 'react';
import { GOOGLE_CLIENT_ID, useAuth } from '@/lib/auth';

/* eslint-disable @typescript-eslint/no-explicit-any */
declare global {
  interface Window {
    google?: any;
  }
}

/** Full-screen login wall shown when signed out. "Continue with Google" via GIS. */
export function LoginGate() {
  const { signInWithIdToken } = useAuth();
  const btnRef = useRef<HTMLDivElement>(null);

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
              /* the gate stays; user can retry */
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

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background text-foreground">
      <div className="text-center">
        <h1 className="text-4xl font-semibold tracking-tight">Codex</h1>
        <p className="mt-2 text-muted-foreground">Your AI engineering assistant</p>
      </div>
      <div ref={btnRef} />
      <p className="text-xs text-muted-foreground">Sign in with Google to continue</p>
    </div>
  );
}
