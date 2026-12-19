import { Link } from 'react-router-dom';
import { Briefcase, Check, MessageSquare, UserCheck, X } from 'lucide-react';
import type { MatchRecord } from '../types/models';

interface MatchCelebrationModalProps {
  match: MatchRecord;
  counterpartName: string;
  onClose: () => void;
}

const CONFETTI_PIECES = [
  { left: '8%', delay: '0s', duration: '2.2s', color: 'bg-electric' },
  { left: '16%', delay: '0.25s', duration: '2.6s', color: 'bg-white' },
  { left: '25%', delay: '0.5s', duration: '2.1s', color: 'bg-electric-400' },
  { left: '34%', delay: '0.1s', duration: '2.5s', color: 'bg-amber-400' },
  { left: '44%', delay: '0.4s', duration: '2.3s', color: 'bg-electric-200' },
  { left: '56%', delay: '0.2s', duration: '2.7s', color: 'bg-white' },
  { left: '66%', delay: '0.55s', duration: '2.2s', color: 'bg-electric' },
  { left: '75%', delay: '0.15s', duration: '2.4s', color: 'bg-amber-300' },
  { left: '84%', delay: '0.45s', duration: '2.5s', color: 'bg-electric-400' },
  { left: '92%', delay: '0.3s', duration: '2.1s', color: 'bg-white' },
] as const;

export function MatchCelebrationModal({
  match,
  counterpartName,
  onClose,
}: MatchCelebrationModalProps) {
  return (
    <div
      className="animate-contract-overlay fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-navy-950/85 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="contract-modal-title"
    >
      {/* Partículas animadas */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {CONFETTI_PIECES.map((piece, idx) => (
          <span
            key={idx}
            className={`animate-contract-confetti absolute -top-6 h-3.5 w-2 rounded-full ${piece.color}`}
            style={{
              left: piece.left,
              animationDelay: piece.delay,
              animationDuration: piece.duration,
            }}
          />
        ))}
      </div>

      <div className="animate-contract-card relative w-full max-w-lg overflow-hidden rounded-3xl border border-white/15 bg-navy p-8 text-center text-white shadow-2xl sm:p-10">
        <div
          className="pointer-events-none absolute -top-24 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full bg-electric/35 blur-3xl"
          aria-hidden="true"
        />

        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar animación de coincidencia"
          className="absolute right-4 top-4 z-10 rounded-xl p-2 text-white/60 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Dos tarjetas que convergen simbolizando el contrato mutuo */}
        <div className="relative mx-auto flex h-24 w-44 items-center justify-center">
          <span
            className="animate-contract-ring absolute h-20 w-20 rounded-full border-2 border-electric-400"
            aria-hidden="true"
          />
          <div className="animate-contract-left flex h-16 w-14 items-center justify-center rounded-2xl border border-white/25 bg-electric shadow-glow">
            <UserCheck className="h-7 w-7 text-white" />
          </div>
          <div className="animate-contract-right -ml-3 flex h-16 w-14 items-center justify-center rounded-2xl border border-navy/10 bg-white shadow-xl">
            <Briefcase className="h-7 w-7 text-navy" />
          </div>
          <span className="absolute -bottom-1 flex h-8 w-8 items-center justify-center rounded-full border-2 border-navy bg-emerald-500 text-white shadow-lg">
            <Check className="h-4 w-4 stroke-[3]" />
          </span>
        </div>

        <p className="relative mt-6 text-xs font-bold uppercase tracking-[0.22em] text-electric-200">
          ¡Coincidencia mutua confirmada!
        </p>

        <h2
          id="contract-modal-title"
          className="animate-contract-title relative mt-2 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl"
        >
          Its` a <span className="text-electric-400">CONTRACT</span>
        </h2>

        <p className="relative mt-4 text-sm leading-relaxed text-white/80">
          Tú y <span className="font-semibold text-white">{counterpartName}</span> expresaron
          interés mutuo para{' '}
          <span className="font-semibold text-white">{match.jobTitle}</span>.
        </p>

        <div className="relative mt-6 rounded-2xl border border-white/15 bg-white/[0.08] p-4 backdrop-blur-sm">
          <p className="font-display text-2xl font-extrabold text-electric-200">
            {match.score}% compatible
          </p>
          <p className="mt-1 text-xs text-white/75">{match.criteriaSummary}</p>
        </div>

        <div className="relative mt-7 flex flex-col gap-2.5 sm:flex-row">
          <Link
            to={`/matches/${match.id}`}
            onClick={onClose}
            className="btn-primary flex-1 py-3.5"
          >
            <MessageSquare className="h-4 w-4" />
            Abrir chat privado
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex flex-1 items-center justify-center rounded-xl border border-white/25 bg-white/10 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-white hover:text-navy"
          >
            Seguir explorando
          </button>
        </div>
      </div>
    </div>
  );
}
