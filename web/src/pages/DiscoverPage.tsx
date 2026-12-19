import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Briefcase,
  CheckCircle2,
  Clock,
  DollarSign,
  ExternalLink,
  FileText,
  Heart,
  MapPin,
  Sparkles,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useMatchNotifications } from '../contexts/MatchNotificationContext';
import { formatOccupationLabel, PANAMA_PROVINCES } from '../data/occupations';
import { fetchActiveJobs, fetchEmployerJobs, formatSalaryRange } from '../lib/jobs';
import {
  buildSwipeId,
  fetchActiveWorkerProfiles,
  fetchUserSwipes,
  recordSwipeAndCheckMatch,
} from '../lib/matches';
import { calculateMatchCompatibility } from '../lib/matching';
import { fetchWorkerProfile } from '../lib/profiles';
import type {
  JobPosting,
  MatchScoreBreakdown,
  WorkerProfile,
} from '../types/models';

interface WorkerDeckItem {
  job: JobPosting;
  compatibility: MatchScoreBreakdown;
}

interface EmployerDeckItem {
  worker: WorkerProfile;
  compatibility: MatchScoreBreakdown;
}

export function DiscoverPage() {
  const { firebaseUser, account } = useAuth();
  const { celebrateMatch } = useMatchNotifications();
  const role = account?.role ?? 'worker';

  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [provinceFilter, setProvinceFilter] = useState('');

  // Estado para trabajador
  const [workerProfile, setWorkerProfile] = useState<WorkerProfile | null>(null);
  const [workerDeck, setWorkerDeck] = useState<WorkerDeckItem[]>([]);

  // Estado para empleador
  const [employerJobs, setEmployerJobs] = useState<JobPosting[]>([]);
  const [selectedJobId, setSelectedJobId] = useState('');
  const [allWorkers, setAllWorkers] = useState<WorkerProfile[]>([]);
  const [swipedIds, setSwipedIds] = useState<Set<string>>(new Set());

  const loadWorkerMode = useCallback(async (uid: string) => {
    setLoading(true);
    setError('');
    try {
      const [profile, jobs, swipes] = await Promise.all([
        fetchWorkerProfile(uid),
        fetchActiveJobs({ maxResults: 60 }),
        fetchUserSwipes(uid),
      ]);

      setWorkerProfile(profile);
      const alreadySwiped = new Set(swipes.map((s) => s.id));
      setSwipedIds(alreadySwiped);

      if (!profile) {
        setWorkerDeck([]);
        return;
      }

      const items: WorkerDeckItem[] = jobs
        .filter((job) => !alreadySwiped.has(buildSwipeId(uid, job.id, job.employerId)))
        .map((job) => ({
          job,
          compatibility: calculateMatchCompatibility(profile, job),
        }))
        .sort((a, b) => b.compatibility.percentage - a.compatibility.percentage);

      setWorkerDeck(items);
    } catch {
      setError('No se pudo cargar el catálogo de descubrimiento. Revisa tu conexión y reglas de Firestore.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadEmployerMode = useCallback(async (uid: string) => {
    setLoading(true);
    setError('');
    try {
      const [myJobs, candidates, swipes] = await Promise.all([
        fetchEmployerJobs(uid),
        fetchActiveWorkerProfiles(),
        fetchUserSwipes(uid),
      ]);

      const activeJobs = myJobs.filter((j) => j.status === 'active');
      setEmployerJobs(activeJobs);
      setAllWorkers(candidates);
      setSwipedIds(new Set(swipes.map((s) => s.id)));
      setSelectedJobId((prev) =>
        prev && activeJobs.some((j) => j.id === prev) ? prev : activeJobs[0]?.id ?? '',
      );
    } catch {
      setError('No se pudieron cargar los candidatos activos. Verifica tu conexión y reglas de Firestore.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!firebaseUser) return;
    if (role === 'worker') {
      void loadWorkerMode(firebaseUser.uid);
    } else if (role === 'employer') {
      void loadEmployerMode(firebaseUser.uid);
    } else {
      setLoading(false);
    }
  }, [firebaseUser, role, loadWorkerMode, loadEmployerMode]);

  const filteredWorkerDeck = useMemo(() => {
    if (!provinceFilter) return workerDeck;
    return workerDeck.filter(
      (item) =>
        item.job.province === provinceFilter ||
        item.job.province.toLowerCase().includes('remoto'),
    );
  }, [workerDeck, provinceFilter]);

  const selectedEmployerJob = useMemo(
    () => employerJobs.find((j) => j.id === selectedJobId) ?? null,
    [employerJobs, selectedJobId],
  );

  const employerDeck = useMemo<EmployerDeckItem[]>(() => {
    if (!firebaseUser || !selectedEmployerJob) return [];
    return allWorkers
      .filter((w) => w.uid !== firebaseUser.uid)
      .filter((w) => !swipedIds.has(buildSwipeId(firebaseUser.uid, selectedEmployerJob.id, w.uid)))
      .filter((w) => !provinceFilter || w.province === provinceFilter)
      .map((worker) => ({
        worker,
        compatibility: calculateMatchCompatibility(worker, selectedEmployerJob),
      }))
      .sort((a, b) => b.compatibility.percentage - a.compatibility.percentage);
  }, [firebaseUser, selectedEmployerJob, allWorkers, swipedIds, provinceFilter]);

  const currentWorkerItem = filteredWorkerDeck[0] ?? null;
  const currentEmployerItem = employerDeck[0] ?? null;

  const handleWorkerDecision = useCallback(
    async (decision: 'like' | 'pass') => {
      if (!firebaseUser || !currentWorkerItem || processing) return;
      setProcessing(true);
      setError('');

      try {
        const { job, compatibility } = currentWorkerItem;
        const swipeId = buildSwipeId(firebaseUser.uid, job.id, job.employerId);
        const result = await recordSwipeAndCheckMatch({
          fromUserId: firebaseUser.uid,
          fromRole: 'worker',
          toUserId: job.employerId,
          workerId: firebaseUser.uid,
          employerId: job.employerId,
          jobId: job.id,
          jobTitle: job.title,
          decision,
          score: compatibility.percentage,
          criteriaSummary: compatibility.summary,
        });

        setSwipedIds((prev) => new Set(prev).add(swipeId));
        setWorkerDeck((prev) => prev.filter((item) => item.job.id !== job.id));

        if (result.matched && result.match) {
          celebrateMatch(result.match, job.companyName);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'No se pudo registrar tu decisión.');
      } finally {
        setProcessing(false);
      }
    },
    [firebaseUser, currentWorkerItem, processing, celebrateMatch],
  );

  const handleEmployerDecision = useCallback(
    async (decision: 'like' | 'pass') => {
      if (!firebaseUser || !selectedEmployerJob || !currentEmployerItem || processing) return;
      setProcessing(true);
      setError('');

      try {
        const { worker, compatibility } = currentEmployerItem;
        const swipeId = buildSwipeId(firebaseUser.uid, selectedEmployerJob.id, worker.uid);
        const result = await recordSwipeAndCheckMatch({
          fromUserId: firebaseUser.uid,
          fromRole: 'employer',
          toUserId: worker.uid,
          workerId: worker.uid,
          employerId: firebaseUser.uid,
          jobId: selectedEmployerJob.id,
          jobTitle: selectedEmployerJob.title,
          decision,
          score: compatibility.percentage,
          criteriaSummary: compatibility.summary,
        });

        setSwipedIds((prev) => new Set(prev).add(swipeId));

        if (result.matched && result.match) {
          celebrateMatch(result.match, worker.fullName);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'No se pudo registrar tu decisión.');
      } finally {
        setProcessing(false);
      }
    },
    [firebaseUser, selectedEmployerJob, currentEmployerItem, processing, celebrateMatch],
  );

  // Atajos de teclado (flecha izquierda = Pasar, flecha derecha = Me interesa)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (processing) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft') {
        if (role === 'worker' && currentWorkerItem) void handleWorkerDecision('pass');
        if (role === 'employer' && currentEmployerItem) void handleEmployerDecision('pass');
      } else if (e.key === 'ArrowRight') {
        if (role === 'worker' && currentWorkerItem) void handleWorkerDecision('like');
        if (role === 'employer' && currentEmployerItem) void handleEmployerDecision('like');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    processing,
    role,
    currentWorkerItem,
    currentEmployerItem,
    handleWorkerDecision,
    handleEmployerDecision,
  ]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-3 text-sm font-medium text-navy/70">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-electric border-t-transparent" />
          Buscando perfiles compatibles...
        </div>
      </div>
    );
  }

  return (
    <div className="bg-navy-50/50 py-10 md:py-12">
      <div className="container-page max-w-4xl space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-electric">
              Coincidencias mutuas
            </p>
            <h1 className="mt-1 font-display text-3xl font-extrabold text-navy">
              {role === 'employer' ? 'Descubrir candidatos' : 'Descubrir vacantes'}
            </h1>
            <p className="mt-1 text-sm text-navy/70">
              Ordenados de mayor a menor compatibilidad. Usa los botones o las flechas ← / →.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={provinceFilter}
              onChange={(e) => setProvinceFilter(e.target.value)}
              aria-label="Filtrar por provincia"
              className="input-field w-48 py-2.5"
            >
              <option value="">Todo Panamá</option>
              {PANAMA_PROVINCES.map((prov) => (
                <option key={prov} value={prov}>
                  {prov}
                </option>
              ))}
            </select>
            <Link to="/matches" className="btn-outline px-4 py-2.5">
              Mis matches
            </Link>
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* MODO ADMINISTRADOR */}
        {role === 'admin' && (
          <div className="rounded-3xl border border-navy/10 bg-white p-10 text-center shadow-sm">
            <p className="text-sm text-navy/75">
              El descubrimiento de coincidencias está disponible para cuentas de trabajador y
              empleador. Gestiona la plataforma desde tu panel administrativo.
            </p>
            <Link to="/panel" className="btn-primary mt-5">
              Ir al panel
            </Link>
          </div>
        )}

        {/* MODO TRABAJADOR */}
        {role === 'worker' && (
          <>
            {!workerProfile ? (
              <div className="rounded-3xl border border-dashed border-navy/20 bg-white p-12 text-center">
                <UserCheck className="mx-auto h-10 w-10 text-electric" />
                <h2 className="mt-4 font-display text-2xl font-bold text-navy">
                  Completa tu perfil primero
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-navy/70">
                  Necesitamos tu profesión u oficio, provincia y expectativa salarial para
                  calcular tu compatibilidad con las vacantes reales de Panamá.
                </p>
                <Link to="/perfil" className="btn-primary mt-6">
                  Completar mi perfil
                </Link>
              </div>
            ) : !currentWorkerItem ? (
              <div className="rounded-3xl border border-dashed border-navy/20 bg-white p-12 text-center">
                <Briefcase className="mx-auto h-10 w-10 text-navy/35" />
                <h2 className="mt-4 font-display text-2xl font-bold text-navy">
                  No hay más vacantes por revisar
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-navy/70">
                  Ya evaluaste todas las oportunidades disponibles con el filtro actual. Vuelve
                  más tarde o cambia de provincia.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <Link to="/matches" className="btn-primary">
                    Ver mis matches
                  </Link>
                  <button
                    type="button"
                    onClick={() => setProvinceFilter('')}
                    className="btn-outline"
                  >
                    Ver todo Panamá
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                <article className="overflow-hidden rounded-3xl border border-navy/10 bg-white shadow-card">
                  <div className="flex flex-wrap items-start justify-between gap-4 bg-navy p-6 text-white sm:p-8">
                    <div className="space-y-2">
                      <span className="inline-flex rounded-lg bg-white/15 px-3 py-1 text-xs font-semibold text-electric-100">
                        {formatOccupationLabel(
                          currentWorkerItem.job.occupationId,
                          currentWorkerItem.job.customOccupation,
                        )}
                      </span>
                      <h2 className="font-display text-2xl font-extrabold sm:text-3xl">
                        {currentWorkerItem.job.title}
                      </h2>
                      <p className="text-sm font-medium text-white/80">
                        {currentWorkerItem.job.companyName}
                      </p>
                    </div>

                    <div className="rounded-2xl bg-electric px-4 py-3 text-center shadow-glow">
                      <p className="font-display text-3xl font-extrabold leading-none">
                        {currentWorkerItem.compatibility.percentage}%
                      </p>
                      <p className="mt-1 text-[11px] font-bold uppercase tracking-wider text-white/90">
                        Match
                      </p>
                    </div>
                  </div>

                  <div className="space-y-6 p-6 sm:p-8">
                    <div className="grid gap-3 rounded-2xl bg-navy-50/70 p-4 text-sm text-navy sm:grid-cols-3">
                      <span className="inline-flex items-center gap-2 font-medium">
                        <MapPin className="h-4 w-4 shrink-0 text-electric" />
                        {currentWorkerItem.job.province}
                        {currentWorkerItem.job.district
                          ? `, ${currentWorkerItem.job.district}`
                          : ''}
                      </span>
                      <span className="inline-flex items-center gap-2 font-medium">
                        <DollarSign className="h-4 w-4 shrink-0 text-electric" />
                        {formatSalaryRange(
                          currentWorkerItem.job.salaryMin,
                          currentWorkerItem.job.salaryMax,
                        )}
                      </span>
                      <span className="inline-flex items-center gap-2 font-medium">
                        <Clock className="h-4 w-4 shrink-0 text-electric" />
                        {currentWorkerItem.job.availability}
                      </span>
                    </div>

                    <p className="text-sm leading-relaxed text-navy/80">
                      {currentWorkerItem.job.description}
                    </p>

                    <div className="grid gap-4 md:grid-cols-2">
                      <div>
                        <h3 className="text-xs font-bold uppercase tracking-wider text-navy/60">
                          Requisitos obligatorios
                        </h3>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {currentWorkerItem.job.requiredCriteria.length > 0 ? (
                            currentWorkerItem.job.requiredCriteria.map((req, idx) => (
                              <span
                                key={`${req}-${idx}`}
                                className="rounded-lg bg-navy px-2.5 py-1 text-xs font-semibold text-white"
                              >
                                {req}
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-navy/50">No especificados</span>
                          )}
                        </div>
                      </div>

                      <div>
                        <h3 className="text-xs font-bold uppercase tracking-wider text-navy/60">
                          Requisitos deseables
                        </h3>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {currentWorkerItem.job.desiredCriteria.length > 0 ? (
                            currentWorkerItem.job.desiredCriteria.map((req, idx) => (
                              <span
                                key={`${req}-${idx}`}
                                className="rounded-lg bg-electric-50 px-2.5 py-1 text-xs font-semibold text-electric"
                              >
                                {req}
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-navy/50">No especificados</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-navy/10 bg-navy-50/50 p-4">
                      <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-electric">
                        <Sparkles className="h-3.5 w-3.5" />
                        Por qué tienes {currentWorkerItem.compatibility.percentage}% de
                        compatibilidad
                      </p>
                      <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
                        {currentWorkerItem.compatibility.criteria.map((c) => (
                          <li key={c.label} className="flex items-start gap-2 text-xs">
                            {c.matched ? (
                              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                            ) : (
                              <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-navy/30" />
                            )}
                            <div>
                              <span className="font-semibold text-navy">{c.label}: </span>
                              <span className="text-navy/70">{c.detail}</span>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-navy/10 pt-5">
                      <Link
                        to={`/vacantes/${currentWorkerItem.job.id}`}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy/70 hover:text-electric"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Ver detalle completo
                      </Link>
                      <span className="text-xs text-navy/50">
                        {filteredWorkerDeck.length} pendiente(s)
                      </span>
                    </div>
                  </div>
                </article>

                <div className="grid grid-cols-2 gap-4">
                  <button
                    type="button"
                    disabled={processing}
                    onClick={() => handleWorkerDecision('pass')}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-navy/15 bg-white py-4 text-base font-bold text-navy transition hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:opacity-60"
                  >
                    <X className="h-5 w-5" />
                    Pasar
                  </button>
                  <button
                    type="button"
                    disabled={processing}
                    onClick={() => handleWorkerDecision('like')}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-electric py-4 text-base font-bold text-white shadow-glow transition hover:bg-electric-600 disabled:opacity-60"
                  >
                    <Heart className="h-5 w-5" />
                    Me interesa
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {/* MODO EMPLEADOR */}
        {role === 'employer' && (
          <>
            {employerJobs.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-navy/20 bg-white p-12 text-center">
                <Briefcase className="mx-auto h-10 w-10 text-electric" />
                <h2 className="mt-4 font-display text-2xl font-bold text-navy">
                  Publica una vacante activa primero
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-navy/70">
                  Para descubrir y evaluar candidatos compatibles necesitas al menos una vacante
                  en estado Activa.
                </p>
                <Link to="/mis-vacantes" className="btn-primary mt-6">
                  Ir a mis vacantes
                </Link>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="rounded-2xl border border-navy/10 bg-white p-4 shadow-sm">
                  <label
                    htmlFor="discover-job-select"
                    className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-navy/60"
                  >
                    Buscando candidatos para la vacante
                  </label>
                  <select
                    id="discover-job-select"
                    value={selectedJobId}
                    onChange={(e) => setSelectedJobId(e.target.value)}
                    className="input-field font-semibold"
                  >
                    {employerJobs.map((job) => (
                      <option key={job.id} value={job.id}>
                        {job.title} — {job.province}
                      </option>
                    ))}
                  </select>
                </div>

                {!currentEmployerItem ? (
                  <div className="rounded-3xl border border-dashed border-navy/20 bg-white p-12 text-center">
                    <UserCheck className="mx-auto h-10 w-10 text-navy/35" />
                    <h2 className="mt-4 font-display text-2xl font-bold text-navy">
                      No hay más candidatos por evaluar
                    </h2>
                    <p className="mx-auto mt-2 max-w-md text-sm text-navy/70">
                      Ya revisaste todos los perfiles activos disponibles para esta vacante.
                    </p>
                    <Link to="/matches" className="btn-primary mt-6">
                      Ver mis matches
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-5">
                    <article className="overflow-hidden rounded-3xl border border-navy/10 bg-white shadow-card">
                      <div className="flex flex-wrap items-start justify-between gap-4 bg-navy p-6 text-white sm:p-8">
                        <div className="flex items-center gap-4">
                          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white/15 font-display text-xl font-bold">
                            {currentEmployerItem.worker.photoURL ? (
                              <img
                                src={currentEmployerItem.worker.photoURL}
                                alt={currentEmployerItem.worker.fullName}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              currentEmployerItem.worker.fullName.slice(0, 2).toUpperCase()
                            )}
                          </div>
                          <div>
                            <span className="inline-flex rounded-lg bg-white/15 px-2.5 py-0.5 text-xs font-semibold text-electric-100">
                              {formatOccupationLabel(
                                currentEmployerItem.worker.occupationId,
                                currentEmployerItem.worker.customOccupation,
                              )}
                            </span>
                            <h2 className="mt-1.5 font-display text-2xl font-extrabold">
                              {currentEmployerItem.worker.fullName}
                            </h2>
                            <p className="text-xs text-white/75">
                              {currentEmployerItem.worker.yearsExperience} años de experiencia ·{' '}
                              {currentEmployerItem.worker.province}
                            </p>
                          </div>
                        </div>

                        <div className="rounded-2xl bg-electric px-4 py-3 text-center shadow-glow">
                          <p className="font-display text-3xl font-extrabold leading-none">
                            {currentEmployerItem.compatibility.percentage}%
                          </p>
                          <p className="mt-1 text-[11px] font-bold uppercase tracking-wider text-white/90">
                            Match
                          </p>
                        </div>
                      </div>

                      <div className="space-y-5 p-6 sm:p-8">
                        {currentEmployerItem.worker.summary && (
                          <p className="text-sm leading-relaxed text-navy/80">
                            {currentEmployerItem.worker.summary}
                          </p>
                        )}

                        <div className="grid gap-3 rounded-2xl bg-navy-50/70 p-4 text-sm text-navy sm:grid-cols-3">
                          <span className="inline-flex items-center gap-2 font-medium">
                            <MapPin className="h-4 w-4 text-electric" />
                            {currentEmployerItem.worker.province}
                            {currentEmployerItem.worker.district
                              ? `, ${currentEmployerItem.worker.district}`
                              : ''}
                          </span>
                          <span className="inline-flex items-center gap-2 font-medium">
                            <Clock className="h-4 w-4 text-electric" />
                            {currentEmployerItem.worker.availability}
                          </span>
                          <span className="inline-flex items-center gap-2 font-medium">
                            <DollarSign className="h-4 w-4 text-electric" />
                            {currentEmployerItem.worker.expectedSalaryMin > 0
                              ? formatSalaryRange(
                                  currentEmployerItem.worker.expectedSalaryMin,
                                  currentEmployerItem.worker.expectedSalaryMax,
                                )
                              : 'A convenir'}
                          </span>
                        </div>

                        <div className="grid gap-4 md:grid-cols-3">
                          <div>
                            <h3 className="text-xs font-bold uppercase tracking-wider text-navy/60">
                              Habilidades
                            </h3>
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {currentEmployerItem.worker.skills.length > 0 ? (
                                currentEmployerItem.worker.skills.map((s, idx) => (
                                  <span
                                    key={`${s}-${idx}`}
                                    className="rounded-lg bg-electric-50 px-2.5 py-1 text-xs font-semibold text-electric"
                                  >
                                    {s}
                                  </span>
                                ))
                              ) : (
                                <span className="text-xs text-navy/50">Sin indicar</span>
                              )}
                            </div>
                          </div>

                          <div>
                            <h3 className="text-xs font-bold uppercase tracking-wider text-navy/60">
                              Certificaciones
                            </h3>
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {currentEmployerItem.worker.certifications.length > 0 ? (
                                currentEmployerItem.worker.certifications.map((c, idx) => (
                                  <span
                                    key={`${c}-${idx}`}
                                    className="rounded-lg bg-navy px-2.5 py-1 text-xs font-semibold text-white"
                                  >
                                    {c}
                                  </span>
                                ))
                              ) : (
                                <span className="text-xs text-navy/50">Sin indicar</span>
                              )}
                            </div>
                          </div>

                          <div>
                            <h3 className="text-xs font-bold uppercase tracking-wider text-navy/60">
                              Licencias
                            </h3>
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {currentEmployerItem.worker.licenses.length > 0 ? (
                                currentEmployerItem.worker.licenses.map((l, idx) => (
                                  <span
                                    key={`${l}-${idx}`}
                                    className="rounded-lg border border-navy/10 bg-navy-50 px-2.5 py-1 text-xs font-semibold text-navy"
                                  >
                                    {l}
                                  </span>
                                ))
                              ) : (
                                <span className="text-xs text-navy/50">Sin indicar</span>
                              )}
                            </div>
                          </div>
                        </div>

                        {currentEmployerItem.worker.resumeURL && (
                          <a
                            href={currentEmployerItem.worker.resumeURL}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 rounded-xl border border-electric/30 bg-electric-50 px-4 py-2.5 text-xs font-bold text-electric transition hover:bg-electric hover:text-white"
                          >
                            <FileText className="h-4 w-4" />
                            Ver currículum ({currentEmployerItem.worker.resumeFileName || 'CV'})
                          </a>
                        )}

                        <div className="rounded-2xl border border-navy/10 bg-navy-50/50 p-4">
                          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-electric">
                            <Sparkles className="h-3.5 w-3.5" />
                            Criterios de compatibilidad
                          </p>
                          <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
                            {currentEmployerItem.compatibility.criteria.map((c) => (
                              <li key={c.label} className="flex items-start gap-2 text-xs">
                                {c.matched ? (
                                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                                ) : (
                                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-navy/30" />
                                )}
                                <div>
                                  <span className="font-semibold text-navy">{c.label}: </span>
                                  <span className="text-navy/70">{c.detail}</span>
                                </div>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </article>

                    <div className="grid grid-cols-2 gap-4">
                      <button
                        type="button"
                        disabled={processing}
                        onClick={() => handleEmployerDecision('pass')}
                        className="inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-navy/15 bg-white py-4 text-base font-bold text-navy transition hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:opacity-60"
                      >
                        <X className="h-5 w-5" />
                        Pasar
                      </button>
                      <button
                        type="button"
                        disabled={processing}
                        onClick={() => handleEmployerDecision('like')}
                        className="inline-flex items-center justify-center gap-2 rounded-2xl bg-electric py-4 text-base font-bold text-white shadow-glow transition hover:bg-electric-600 disabled:opacity-60"
                      >
                        <Heart className="h-5 w-5" />
                        Me interesa
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
