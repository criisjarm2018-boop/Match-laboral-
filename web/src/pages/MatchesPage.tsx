import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Ban,
  Flag,
  HeartHandshake,
  MessageSquareLock,
  Send,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  sendMatchMessage,
  submitReport,
  subscribeToMatchMessages,
  subscribeToUserMatches,
  updateMatchStatus,
} from '../lib/matches';
import { fetchEmployerProfile, fetchWorkerProfile } from '../lib/profiles';
import type { ChatMessage, MatchRecord } from '../types/models';

interface CounterpartInfo {
  name: string;
  subtitle: string;
  photoURL?: string;
}

export function MatchesPage() {
  const { matchId } = useParams<{ matchId?: string }>();
  const navigate = useNavigate();
  const { firebaseUser, account } = useAuth();

  const [matches, setMatches] = useState<MatchRecord[]>([]);
  const [counterparts, setCounterparts] = useState<Record<string, CounterpartInfo>>({});
  const [loadingMatches, setLoadingMatches] = useState(true);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!firebaseUser) return;
    setLoadingMatches(true);
    const unsub = subscribeToUserMatches(
      firebaseUser.uid,
      (list) => {
        setMatches(list);
        setLoadingMatches(false);
      },
      (err) => {
        setError(err.message);
        setLoadingMatches(false);
      },
    );
    return () => unsub();
  }, [firebaseUser]);

  // Cargar nombre y foto de cada contraparte
  useEffect(() => {
    if (!firebaseUser || matches.length === 0) return;
    let mounted = true;

    const loadCounterparts = async () => {
      const next: Record<string, CounterpartInfo> = {};
      await Promise.all(
        matches.map(async (m) => {
          const isWorker = firebaseUser.uid === m.workerId;
          try {
            if (isWorker) {
              const emp = await fetchEmployerProfile(m.employerId);
              next[m.id] = {
                name: emp?.companyName || emp?.displayName || 'Empleador',
                subtitle: emp?.province || 'Panamá',
                photoURL: emp?.logoURL,
              };
            } else {
              const wrk = await fetchWorkerProfile(m.workerId);
              next[m.id] = {
                name: wrk?.fullName || 'Candidato',
                subtitle: wrk?.province || 'Panamá',
                photoURL: wrk?.photoURL,
              };
            }
          } catch {
            next[m.id] = {
              name: isWorker ? 'Empleador' : 'Candidato',
              subtitle: 'Panamá',
            };
          }
        }),
      );
      if (mounted) setCounterparts((prev) => ({ ...prev, ...next }));
    };

    void loadCounterparts();
    return () => {
      mounted = false;
    };
  }, [firebaseUser, matches]);

  const activeMatch =
    matches.find((m) => m.id === matchId) ??
    (!matchId && matches.length > 0 ? matches[0] : null);

  useEffect(() => {
    if (!activeMatch) {
      setMessages([]);
      return;
    }
    if (activeMatch.status !== 'matched') {
      setMessages([]);
      return;
    }

    const unsub = subscribeToMatchMessages(
      activeMatch.id,
      (list) => setMessages(list),
      (err) => setError(err.message),
    );
    return () => unsub();
  }, [activeMatch]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !activeMatch || !draft.trim() || sending) return;
    if (activeMatch.status !== 'matched') return;

    setSending(true);
    setError('');
    try {
      await sendMatchMessage(activeMatch.id, firebaseUser.uid, draft);
      setDraft('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo enviar el mensaje. Verifica que el match siga activo.',
      );
    } finally {
      setSending(false);
    }
  };

  const handleBlockMatch = async () => {
    if (!activeMatch) return;
    const confirmed = window.confirm(
      '¿Bloquear esta conversación? El chat privado quedará deshabilitado.',
    );
    if (!confirmed) return;
    try {
      await updateMatchStatus(activeMatch.id, 'blocked');
      setInfoMsg('La coincidencia fue bloqueada y el chat se deshabilitó.');
    } catch {
      setError('No se pudo actualizar el estado del match.');
    }
  };

  const handleReportSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !activeMatch || !reportReason.trim()) return;
    try {
      await submitReport({
        reporterId: firebaseUser.uid,
        targetType: 'match',
        targetId: activeMatch.id,
        reason: reportReason,
      });
      setReportReason('');
      setReportOpen(false);
      setInfoMsg('Tu reporte fue enviado al equipo administrativo.');
    } catch {
      setError('No se pudo enviar el reporte.');
    }
  };

  const formatTime = (msg: ChatMessage) => {
    const date = msg.createdAt?.toDate?.();
    if (!date) return 'Enviando...';
    return date.toLocaleTimeString('es-PA', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="bg-navy-50/50 py-8 md:py-10">
      <div className="container-page space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-electric">
              Mensajería privada
            </p>
            <h1 className="font-display text-3xl font-extrabold text-navy">
              Mis matches y chat
            </h1>
          </div>
          {account?.role !== 'admin' && (
            <Link to="/descubrir" className="btn-primary px-5 py-2.5">
              Seguir descubriendo
            </Link>
          )}
        </div>

        {error && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {infoMsg && (
          <div className="rounded-2xl border border-electric/25 bg-electric-50 p-4 text-sm font-medium text-navy">
            {infoMsg}
          </div>
        )}

        {loadingMatches ? (
          <div className="flex min-h-[45vh] items-center justify-center rounded-3xl border border-navy/10 bg-white">
            <div className="flex items-center gap-3 text-sm font-medium text-navy/70">
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-electric border-t-transparent" />
              Cargando coincidencias...
            </div>
          </div>
        ) : matches.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-navy/20 bg-white p-12 text-center">
            <HeartHandshake className="mx-auto h-11 w-11 text-electric" />
            <h2 className="mt-4 font-display text-2xl font-bold text-navy">
              Aún no tienes coincidencias mutuas
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-navy/70">
              Cuando tú y la otra parte expresen interés mutuo por la misma vacante, aparecerá
              aquí y se desbloqueará el chat privado.
            </p>
            {account?.role !== 'admin' && (
              <Link to="/descubrir" className="btn-primary mt-6">
                Empezar a descubrir
              </Link>
            )}
          </div>
        ) : (
          <div className="grid min-h-[560px] overflow-hidden rounded-3xl border border-navy/10 bg-white shadow-card lg:grid-cols-12">
            {/* Lista de matches */}
            <aside
              className={`border-b border-navy/10 lg:col-span-4 lg:border-b-0 lg:border-r ${
                matchId ? 'hidden lg:block' : 'block'
              }`}
            >
              <div className="border-b border-navy/10 px-5 py-4">
                <p className="text-xs font-bold uppercase tracking-wider text-navy/60">
                  Coincidencias ({matches.length})
                </p>
              </div>
              <ul className="divide-y divide-navy/5">
                {matches.map((m) => {
                  const cp = counterparts[m.id];
                  const isSelected = activeMatch?.id === m.id;
                  return (
                    <li key={m.id}>
                      <button
                        type="button"
                        onClick={() => navigate(`/matches/${m.id}`)}
                        className={`flex w-full items-center gap-3 px-5 py-4 text-left transition ${
                          isSelected ? 'bg-electric-50' : 'hover:bg-navy-50/70'
                        }`}
                      >
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-navy text-sm font-bold text-white">
                          {cp?.photoURL ? (
                            <img
                              src={cp.photoURL}
                              alt={cp.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            (cp?.name || 'ML').slice(0, 2).toUpperCase()
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-sm font-bold text-navy">
                              {cp?.name || 'Cargando...'}
                            </p>
                            <span className="shrink-0 rounded-full bg-electric/15 px-2 py-0.5 text-[11px] font-bold text-electric">
                              {m.score}%
                            </span>
                          </div>
                          <p className="truncate text-xs text-navy/65">{m.jobTitle}</p>
                          {m.status !== 'matched' && (
                            <span className="mt-1 inline-block text-[11px] font-semibold text-red-600">
                              Conversación {m.status === 'blocked' ? 'bloqueada' : 'archivada'}
                            </span>
                          )}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </aside>

            {/* Panel de chat privado */}
            <section className="flex flex-col lg:col-span-8">
              {activeMatch ? (
                <>
                  <header className="flex items-center justify-between gap-3 border-b border-navy/10 px-5 py-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <button
                        type="button"
                        onClick={() => navigate('/matches')}
                        className="rounded-lg p-2 text-navy/70 hover:bg-navy-50 lg:hidden"
                        aria-label="Volver a matches"
                      >
                        <ArrowLeft className="h-4 w-4" />
                      </button>
                      <div className="min-w-0">
                        <h2 className="truncate font-display text-base font-bold text-navy">
                          {counterparts[activeMatch.id]?.name || 'Coincidencia'}
                        </h2>
                        <p className="truncate text-xs text-navy/60">
                          {activeMatch.jobTitle} · {activeMatch.score}% compatible
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setReportOpen((prev) => !prev)}
                        className="rounded-xl p-2 text-navy/60 transition hover:bg-navy-50 hover:text-navy"
                        aria-label="Reportar conversación"
                        title="Reportar"
                      >
                        <Flag className="h-4 w-4" />
                      </button>
                      {activeMatch.status === 'matched' && (
                        <button
                          type="button"
                          onClick={handleBlockMatch}
                          className="rounded-xl p-2 text-navy/60 transition hover:bg-red-50 hover:text-red-700"
                          aria-label="Bloquear coincidencia"
                          title="Bloquear"
                        >
                          <Ban className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </header>

                  {reportOpen && (
                    <form
                      onSubmit={handleReportSubmit}
                      className="flex flex-wrap items-center gap-2 border-b border-amber-200 bg-amber-50 px-5 py-3"
                    >
                      <input
                        type="text"
                        required
                        maxLength={500}
                        value={reportReason}
                        onChange={(e) => setReportReason(e.target.value)}
                        placeholder="Describe el motivo del reporte..."
                        className="input-field flex-1 py-2 text-xs"
                      />
                      <button type="submit" className="btn-navy px-4 py-2 text-xs">
                        Enviar reporte
                      </button>
                    </form>
                  )}

                  {activeMatch.status !== 'matched' ? (
                    <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
                      <MessageSquareLock className="h-10 w-10 text-navy/35" />
                      <p className="mt-3 text-sm font-semibold text-navy">
                        Este chat privado ya no está activo.
                      </p>
                      <p className="mt-1 text-xs text-navy/60">
                        Solo las coincidencias en estado activo permiten enviar mensajes.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="flex-1 space-y-3 overflow-y-auto bg-navy-50/35 p-5 max-h-[440px]">
                        {messages.length === 0 ? (
                          <div className="py-12 text-center text-sm text-navy/60">
                            <MessageSquareLock className="mx-auto mb-2 h-8 w-8 text-electric/70" />
                            <p className="font-semibold text-navy">
                              ¡Chat privado desbloqueado!
                            </p>
                            <p className="mt-1 text-xs">
                              Envía el primer mensaje para coordinar una entrevista.
                            </p>
                          </div>
                        ) : (
                          messages.map((msg) => {
                            const mine = msg.senderId === firebaseUser?.uid;
                            return (
                              <div
                                key={msg.id}
                                className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
                              >
                                <div
                                  className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                                    mine
                                      ? 'bg-electric text-white rounded-br-sm'
                                      : 'bg-white text-navy border border-navy/10 rounded-bl-sm'
                                  }`}
                                >
                                  <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                                  <p
                                    className={`mt-1 text-[10px] ${
                                      mine ? 'text-white/75 text-right' : 'text-navy/45'
                                    }`}
                                  >
                                    {formatTime(msg)}
                                  </p>
                                </div>
                              </div>
                            );
                          })
                        )}
                        <div ref={messagesEndRef} />
                      </div>

                      <form
                        onSubmit={handleSend}
                        className="flex items-center gap-2 border-t border-navy/10 bg-white p-4"
                      >
                        <input
                          type="text"
                          value={draft}
                          onChange={(e) => setDraft(e.target.value)}
                          maxLength={2000}
                          placeholder="Escribe un mensaje privado..."
                          className="input-field flex-1"
                        />
                        <button
                          type="submit"
                          disabled={!draft.trim() || sending}
                          className="btn-primary px-5 py-3"
                          aria-label="Enviar mensaje"
                        >
                          <Send className="h-4 w-4" />
                        </button>
                      </form>
                    </>
                  )}
                </>
              ) : (
                <div className="flex flex-1 items-center justify-center p-10 text-sm text-navy/60">
                  Selecciona una coincidencia para abrir el chat privado.
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
