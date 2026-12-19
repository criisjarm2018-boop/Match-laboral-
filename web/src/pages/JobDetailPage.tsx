import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock,
  DollarSign,
  Heart,
  MapPin,
  MessageSquare,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useMatchNotifications } from '../contexts/MatchNotificationContext';
import { formatOccupationLabel, getCategoryById } from '../data/occupations';
import { fetchJobById, formatSalaryRange, JOB_STATUS_LABELS } from '../lib/jobs';
import {
  buildMatchId,
  fetchExistingSwipe,
  fetchMatchById,
  recordSwipeAndCheckMatch,
} from '../lib/matches';
import { calculateMatchCompatibility } from '../lib/matching';
import { fetchEmployerProfile, fetchWorkerProfile } from '../lib/profiles';
import type {
  EmployerProfile,
  JobPosting,
  MatchRecord,
  SwipeAction,
  WorkerProfile,
} from '../types/models';

export function JobDetailPage() {
  const { jobId } = useParams<{ jobId: string }>();
  const { firebaseUser, account } = useAuth();
  const { celebrateMatch } = useMatchNotifications();

  const [job, setJob] = useState<JobPosting | null>(null);
  const [employer, setEmployer] = useState<EmployerProfile | null>(null);
  const [workerProfile, setWorkerProfile] = useState<WorkerProfile | null>(null);
  const [existingSwipe, setExistingSwipe] = useState<SwipeAction | null>(null);
  const [existingMatch, setExistingMatch] = useState<MatchRecord | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!jobId) {
      setError('Vacante no encontrada.');
      setLoading(false);
      return;
    }

    let mounted = true;
    setLoading(true);
    fetchJobById(jobId)
      .then(async (loadedJob) => {
        if (!mounted) return;
        if (!loadedJob) {
          setError('Esta vacante no existe o ya no se encuentra disponible.');
          return;
        }
        setJob(loadedJob);
        try {
          const emp = await fetchEmployerProfile(loadedJob.employerId);
          if (mounted) setEmployer(emp);
        } catch {
          // Si falla la carga del perfil de empresa, mostramos igual la vacante.
        }
      })
      .catch(() => {
        if (mounted) {
          setError('No fue posible cargar la vacante en este momento.');
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [jobId]);

  useEffect(() => {
    if (!firebaseUser || account?.role !== 'worker' || !job) {
      setWorkerProfile(null);
      setExistingSwipe(null);
      setExistingMatch(null);
      return;
    }
    let mounted = true;
    Promise.all([
      fetchWorkerProfile(firebaseUser.uid),
      fetchExistingSwipe(firebaseUser.uid, job.id, job.employerId),
      fetchMatchById(buildMatchId(job.id, firebaseUser.uid)),
    ])
      .then(([profile, swipe, match]) => {
        if (!mounted) return;
        setWorkerProfile(profile);
        setExistingSwipe(swipe);
        setExistingMatch(match);
      })
      .catch(() => {
        if (mounted) {
          setWorkerProfile(null);
        }
      });

    return () => {
      mounted = false;
    };
  }, [firebaseUser, account?.role, job]);

  const compatibility = useMemo(() => {
    if (!job || !workerProfile) return null;
    return calculateMatchCompatibility(workerProfile, job);
  }, [job, workerProfile]);

  const handleWorkerDecision = async (decision: 'like' | 'pass') => {
    if (!firebaseUser || !job || !compatibility || submitting) return;
    setSubmitting(true);
    setActionError('');

    try {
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

      setExistingSwipe({
        id: `${firebaseUser.uid}_${job.id}_${job.employerId}`,
        fromUserId: firebaseUser.uid,
        fromRole: 'worker',
        toUserId: job.employerId,
        jobId: job.id,
        decision,
        createdAt: null,
      });

      if (result.matched && result.match) {
        setExistingMatch(result.match);
        celebrateMatch(result.match, job.companyName);
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'No se pudo registrar tu decisión.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-3 text-sm font-medium text-navy/70">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-electric border-t-transparent" />
          Cargando vacante...
        </div>
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="container-page py-16">
        <div className="mx-auto max-w-lg rounded-3xl border border-navy/10 bg-white p-10 text-center shadow-sm">
          <AlertCircle className="mx-auto h-10 w-10 text-navy/40" />
          <h1 className="mt-4 font-display text-2xl font-bold text-navy">
            Vacante no disponible
          </h1>
          <p className="mt-2 text-sm text-navy/65">{error}</p>
          <Link to="/vacantes" className="btn-primary mt-6">
            Volver a vacantes
          </Link>
        </div>
      </div>
    );
  }

  const category = getCategoryById(job.categoryId);

  return (
    <div className="bg-navy-50/50 py-10 md:py-12">
      <div className="container-page max-w-5xl space-y-6">
        <Link
          to="/vacantes"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-electric hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver al listado de vacantes
        </Link>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Contenido principal */}
          <div className="space-y-6 lg:col-span-8">
            <section className="rounded-3xl border border-navy/10 bg-white p-6 shadow-sm sm:p-8">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-electric-50 px-3 py-1 text-xs font-semibold text-electric">
                  {formatOccupationLabel(job.occupationId, job.customOccupation)}
                </span>
                {category && (
                  <span className="rounded-lg bg-navy-50 px-3 py-1 text-xs font-medium text-navy/70">
                    {category.name}
                  </span>
                )}
                {job.status !== 'active' && (
                  <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
                    {JOB_STATUS_LABELS[job.status]}
                  </span>
                )}
              </div>

              <h1 className="mt-4 font-display text-3xl font-extrabold text-navy">
                {job.title}
              </h1>
              <p className="mt-1.5 text-base font-semibold text-navy/75">{job.companyName}</p>

              <div className="mt-6 grid gap-3 rounded-2xl bg-navy-50/70 p-4 text-sm text-navy sm:grid-cols-3">
                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-electric" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-navy/55">
                      Ubicación
                    </p>
                    <p className="font-semibold">
                      {job.province}
                      {job.district ? `, ${job.district}` : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <DollarSign className="mt-0.5 h-4 w-4 shrink-0 text-electric" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-navy/55">
                      Salario
                    </p>
                    <p className="font-semibold">{formatSalaryRange(job.salaryMin, job.salaryMax)}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-electric" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-navy/55">
                      Modalidad
                    </p>
                    <p className="font-semibold">{job.availability}</p>
                  </div>
                </div>
              </div>

              <div className="mt-6 space-y-2">
                <h2 className="font-display text-lg font-bold text-navy">Descripción</h2>
                <p className="whitespace-pre-line text-sm leading-relaxed text-navy/80">
                  {job.description}
                </p>
              </div>

              <div className="mt-6 space-y-2">
                <h2 className="font-display text-lg font-bold text-navy">Horario</h2>
                <p className="text-sm text-navy/80">{job.schedule}</p>
              </div>
            </section>

            <section className="rounded-3xl border border-navy/10 bg-white p-6 shadow-sm sm:p-8">
              <div className="grid gap-6 md:grid-cols-2">
                <div>
                  <h2 className="font-display text-base font-bold text-navy">
                    Requisitos obligatorios
                  </h2>
                  {job.requiredCriteria.length > 0 ? (
                    <ul className="mt-3 space-y-2">
                      {job.requiredCriteria.map((req, idx) => (
                        <li
                          key={`${req}-${idx}`}
                          className="flex items-start gap-2 text-sm text-navy/80"
                        >
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-navy" />
                          <span>{req}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-sm text-navy/55">No especificados.</p>
                  )}
                </div>

                <div>
                  <h2 className="font-display text-base font-bold text-navy">
                    Requisitos deseables
                  </h2>
                  {job.desiredCriteria.length > 0 ? (
                    <ul className="mt-3 space-y-2">
                      {job.desiredCriteria.map((req, idx) => (
                        <li
                          key={`${req}-${idx}`}
                          className="flex items-start gap-2 text-sm text-navy/80"
                        >
                          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-electric" />
                          <span>{req}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-sm text-navy/55">No especificados.</p>
                  )}
                </div>
              </div>
            </section>
          </div>

          {/* Barra lateral: compatibilidad, interés mutuo y empresa */}
          <aside className="space-y-6 lg:col-span-4">
            {compatibility ? (
              <div className="rounded-3xl border border-electric/25 bg-white p-6 shadow-card">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-electric">
                      Compatibilidad
                    </p>
                    <p className="mt-0.5 text-xs text-navy/65">{compatibility.summary}</p>
                  </div>
                  <span className="rounded-2xl bg-electric px-3.5 py-2 font-display text-xl font-extrabold text-white">
                    {compatibility.percentage}%
                  </span>
                </div>

                <ul className="mt-5 space-y-3 border-t border-navy/10 pt-4">
                  {compatibility.criteria.map((criterion) => (
                    <li key={criterion.label} className="flex items-start gap-2.5 text-xs">
                      {criterion.matched ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      ) : (
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-navy/30" />
                      )}
                      <div>
                        <p className="font-semibold text-navy">
                          {criterion.label}{' '}
                          <span className="font-normal text-navy/50">({criterion.weight}%)</span>
                        </p>
                        <p className="text-navy/65">{criterion.detail}</p>
                      </div>
                    </li>
                  ))}
                </ul>

                {actionError && (
                  <p className="mt-4 rounded-xl bg-red-50 p-3 text-xs font-medium text-red-700">
                    {actionError}
                  </p>
                )}

                <div className="mt-5 space-y-2.5 border-t border-navy/10 pt-4">
                  {existingMatch ? (
                    <Link to={`/matches/${existingMatch.id}`} className="btn-primary w-full">
                      <MessageSquare className="h-4 w-4" />
                      ¡Es Match! Abrir chat
                    </Link>
                  ) : existingSwipe ? (
                    <div
                      className={`rounded-xl p-3 text-center text-xs font-semibold ${
                        existingSwipe.decision === 'like'
                          ? 'bg-electric-50 text-electric'
                          : 'bg-navy-50 text-navy/70'
                      }`}
                    >
                      {existingSwipe.decision === 'like'
                        ? 'Ya expresaste interés. Te notificaremos en Matches cuando la empresa también te elija.'
                        : 'Marcaste esta vacante como pasada.'}
                    </div>
                  ) : job.status === 'active' ? (
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleWorkerDecision('pass')}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-navy/15 bg-white py-3 text-xs font-bold text-navy transition hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:opacity-60"
                      >
                        <X className="h-4 w-4" />
                        Pasar
                      </button>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleWorkerDecision('like')}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-electric py-3 text-xs font-bold text-white shadow-glow transition hover:bg-electric-600 disabled:opacity-60"
                      >
                        <Heart className="h-4 w-4" />
                        Me interesa
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>
            ) : (
              <div className="rounded-3xl border border-navy/10 bg-navy p-6 text-white">
                <p className="text-xs font-bold uppercase tracking-wider text-electric-200">
                  Coincidencia mutua
                </p>
                <h2 className="mt-2 font-display text-xl font-bold">
                  Descubre tu porcentaje de compatibilidad
                </h2>
                <p className="mt-2 text-sm text-white/75">
                  {firebaseUser
                    ? account?.role === 'worker'
                      ? 'Completa tu perfil profesional para ver qué tanto encajas con esta vacante y expresar interés.'
                      : 'Solo las cuentas de trabajador muestran compatibilidad con vacantes.'
                    : 'Crea una cuenta gratuita como trabajador para calcular tu compatibilidad y hacer Match.'}
                </p>
                <Link
                  to={
                    firebaseUser
                      ? account?.role === 'worker'
                        ? '/perfil'
                        : '/descubrir'
                      : '/acceso?modo=registro&rol=worker'
                  }
                  className="btn-primary mt-5 w-full"
                >
                  {firebaseUser
                    ? account?.role === 'worker'
                      ? 'Completar mi perfil'
                      : 'Descubrir candidatos'
                    : 'BUSCO EMPLEO'}
                </Link>
              </div>
            )}

            <div className="rounded-3xl border border-navy/10 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-navy/10 bg-navy-50">
                  {employer?.logoURL ? (
                    <img
                      src={employer.logoURL}
                      alt={job.companyName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Building2 className="h-6 w-6 text-navy/40" />
                  )}
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-navy">
                    {employer?.companyName || job.companyName}
                  </h2>
                  <p className="text-xs text-navy/60">
                    {employer?.industry || employer?.province || job.province}
                  </p>
                </div>
              </div>
              {employer?.description && (
                <p className="mt-4 text-sm leading-relaxed text-navy/70">
                  {employer.description}
                </p>
              )}
              {employer?.website && (
                <a
                  href={employer.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex text-xs font-semibold text-electric hover:underline"
                >
                  Visitar sitio web
                </a>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
