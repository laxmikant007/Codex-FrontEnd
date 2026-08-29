import React from 'react';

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
    <div className="flex flex-col items-center justify-center h-full px-4 pb-8 select-none">
      <div className="text-center mb-10">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground mb-2">Codex</h1>
        <p className="text-muted-foreground text-base">Your AI engineering assistant</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full max-w-lg">
        {SUGGESTIONS.map(s => (
          <button
            key={s.label}
            onClick={() => onSuggestion(s.prompt)}
            className="text-left px-4 py-3.5 rounded-xl border border-border bg-surface hover:bg-surface-muted transition-colors text-sm text-foreground/80 hover:text-foreground font-medium"
          >
            {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}
