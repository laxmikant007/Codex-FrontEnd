import { GLSLHills } from '@/components/ui/GLSLHills';

const SUGGESTIONS = [
  {
    label: 'Build a Cloudflare Worker',
    prompt: 'How do I build a Cloudflare Worker API with a D1 database?',
  },
  {
    label: 'Explain WebSockets',
    prompt: 'Explain how WebSockets work and when to use them vs HTTP.',
  },
  {
    label: 'Debug TypeScript',
    prompt: 'What are common TypeScript errors and how do I fix them?',
  },
  {
    label: 'Design a backend',
    prompt: 'How do I design a scalable microservices backend architecture?',
  },
];

interface WelcomeScreenProps {
  onSuggestion: (prompt: string) => void;
}

export function WelcomeScreen({ onSuggestion }: WelcomeScreenProps) {
  return (
    <div className="relative flex flex-col items-center justify-center h-full px-4 pb-8 select-none overflow-hidden">

      {/* Animated GLSL Hills background */}
      <GLSLHills opacity={0.75} speed={0.4} />

      {/* Radial fade — darkens edges so content stays readable */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse 80% 70% at 50% 60%, transparent 30%, var(--background) 90%)',
          zIndex: 1,
        }}
      />

      {/* Content */}
      <div className="relative z-10 flex flex-col items-center w-full">
        {/* Title */}
        <div className="text-center mb-10">
          <h1
            className="text-5xl font-bold tracking-tight text-foreground mb-3"
            style={{
              textShadow: '0 0 40px rgba(255,255,255,0.12), 0 2px 8px rgba(0,0,0,0.6)',
              letterSpacing: '-0.02em',
            }}
          >
            Codex
          </h1>
          <p className="text-muted-foreground text-base tracking-wide">
            Your AI engineering assistant
          </p>
        </div>

        {/* Suggestion chips */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full max-w-lg">
          {SUGGESTIONS.map(s => (
            <button
              key={s.label}
              onClick={() => onSuggestion(s.prompt)}
              className="group text-left px-4 py-3.5 rounded-xl border border-border/60 transition-all duration-200 text-sm text-foreground/75 hover:text-foreground font-medium"
              style={{
                background: 'rgba(255,255,255,0.04)',
                backdropFilter: 'blur(12px)',
                WebkitBackdropFilter: 'blur(12px)',
              }}
              onMouseEnter={e => {
                (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.08)';
                (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(255,255,255,0.2)';
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.04)';
                (e.currentTarget as HTMLButtonElement).style.borderColor = '';
              }}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
