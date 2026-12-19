import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  Building2,
  FileText,
  HeartHandshake,
  MessageSquareLock,
  ShieldCheck,
  UserCircle,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { formatOccupationLabel } from '../data/occupations';
import { fetchEmployerJobs } from '../lib/jobs';
import { subscribeToUserMatches } from '../lib/matches';
import { calculateWorkerProfileCompletion, fetchWorkerProfile } from '../lib/profiles';
import type { WorkerProfile } from '../types/models';

const ROLE_LABELS = {
  worker: 'Trabajador',
  employer: 'Empleador',
  admin: 'Administrador',
} as const;

export function DashboardPage() {
  const { firebaseUser, account } = useAuth();
  const role = account?.role ?? 'worker';

  const [workerProfile, setWorkerProfile] = useState<WorkerProfile | null>(null);
  const [employerJobCount, setEmployerJobCount] = useState<number | null>(null);
  const [matchCount, setMatchCount] = useState<number | null>(null);

  useEffect(() => {
    if (!firebaseUser) return;
    let mounted = true;

    const unsubMatches = subscribeToUserMatches(
      firebaseUser.uid,
      (list) => {
        if (mounted) setMatchCount(list.filter((m) => m.status === 'matched').length);
      },
      () => {
        if (mounted) setMatchCount(null);
      },
    );

    if (role === 'worker') {
      fetchWorkerProfile(firebaseUser.uid)
        .then((profile) => {
          if (mounted) setWorkerProfile(profile);
        })
        .catch(() => {
          if (mounted) setWorkerProfile(null);
        });
    } else if (role === 'employer') {
      fetchEmployerJobs(firebaseUser.uid)
        .then((jobs) => {
          if (mounted) setEmployerJobCount(jobs.length);
        })
        .catch(() => {
          if (mounted) setEmployerJobCount(null);
        });
    }

    return () => {
      mounted = false;
      unsubMatches();
    };
  }, [firebaseUser, role]);

  const occupationLabel = account?.occupationId
    ? formatOccupationLabel(account.occupationId, account.customOccupation)
    : 'Sin definir';

  const workerCompletion = calculateWorkerProfileCompletion(workerProfile);

  return (
    <div className="bg-navy-50/50 py-12">
      <div className="container-page space-y-8">
        <div className="flex flex-col justify-between gap-5 rounded-3xl bg-navy p-8 text-white md:flex-row md:items-center">
          <div className="space-y-2">
            <span className="inline-flex items-center rounded-full bg-electric/25 px-3 py-1 text-xs font-bold uppercase tracking-wider text-electric-100">
              Panel de {ROLE_LABELS[role]}
            </span>
            <h1 className="font-display text-3xl font-extrabold">
              Hola, {account?.fullName ?? firebaseUser?.displayName ?? 'usuario'}
            </h1>
            <p className="text-sm text-white/75">
              {firebaseUser?.email} · {account?.province ?? 'Panamá'}
              {role === 'worker' && account?.occupationId ? ` · ${occupationLabel}` : ''}
              {role === 'employer' && account?.companyName ? ` · ${account.companyName}` : ''}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            {role !== 'admin' && (
              <Link to="/descubrir" className="btn-primary shrink-0">
                Descubrir y hacer Match
              </Link>
            )}
            <Link
              to="/matches"
              className="inline-flex items-center justify-center rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white hover:text-navy"
            >
              Mis matches{matchCount !== null ? ` (${matchCount})` : ''}
            </Link>
          </div>
        </div>

        <div className="rounded-2xl border border-electric/25 bg-electric-50 p-5 text-sm text-navy">
          <p className="font-semibold">
            Plataforma completa activa (Etapas 1–4)
          </p>
          <p className="mt-1 text-navy/75">
            Portada, perfiles, Storage, vacantes, coincidencias bidireccionales con animación{' '}
            <span className="font-semibold">&ldquo;Its` a CONTRACT&rdquo;</span>, chat privado
            y panel administrativo ya están integrados con Firebase real.
          </p>
        </div>

        {role === 'worker' && (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            <Link
              to="/perfil"
              className="group flex flex-col rounded-2xl border border-electric/30 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-card"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-electric-50 text-electric">
                  <UserCircle className="h-5 w-5" />
                </span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                  {workerCompletion}% listo
                </span>
              </div>
              <h2 className="mt-4 font-display text-base font-bold text-navy group-hover:text-electric">
                Perfil profesional
              </h2>
              <p className="mt-2 text-sm text-navy/65">
                Experiencia, habilidades, certificaciones, licencias, disponibilidad y salario
                esperado.
              </p>
              <span className="mt-auto inline-flex items-center gap-1 pt-4 text-xs font-bold text-electric">
                Editar perfil
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>

            <Link
              to="/perfil"
              className="group flex flex-col rounded-2xl border border-electric/30 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-card"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-electric-50 text-electric">
                  <FileText className="h-5 w-5" />
                </span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                  {workerProfile?.resumeURL ? 'CV adjunto' : 'Disponible'}
                </span>
              </div>
              <h2 className="mt-4 font-display text-base font-bold text-navy group-hover:text-electric">
                Foto y currículum
              </h2>
              <p className="mt-2 text-sm text-navy/65">
                Carga segura de fotografía y hoja de vida PDF/DOCX en Firebase Storage.
              </p>
              <span className="mt-auto inline-flex items-center gap-1 pt-4 text-xs font-bold text-electric">
                Gestionar archivos
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>

            <Link
              to="/descubrir"
              className="group flex flex-col rounded-2xl border border-electric/30 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-card"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-electric-50 text-electric">
                  <HeartHandshake className="h-5 w-5" />
                </span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                  Activo
                </span>
              </div>
              <h2 className="mt-4 font-display text-base font-bold text-navy group-hover:text-electric">
                Descubrir y hacer Match
              </h2>
              <p className="mt-2 text-sm text-navy/65">
                Evalúa vacantes ordenadas por % de compatibilidad y genera coincidencias
                mutuas.
              </p>
              <span className="mt-auto inline-flex items-center gap-1 pt-4 text-xs font-bold text-electric">
                Empezar
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>

            <Link
              to="/matches"
              className="group flex flex-col rounded-2xl border border-electric/30 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-card"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-electric-50 text-electric">
                  <MessageSquareLock className="h-5 w-5" />
                </span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                  {matchCount !== null ? `${matchCount} activos` : 'Activo'}
                </span>
              </div>
              <h2 className="mt-4 font-display text-base font-bold text-navy group-hover:text-electric">
                Chat privado
              </h2>
              <p className="mt-2 text-sm text-navy/65">
                Disponible exclusivamente tras una coincidencia mutua válida.
              </p>
              <span className="mt-auto inline-flex items-center gap-1 pt-4 text-xs font-bold text-electric">
                Abrir mensajes
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          </div>
        )}

        {role === 'employer' && (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            <Link
              to="/empresa"
              className="group flex flex-col rounded-2xl border border-electric/30 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-card"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-electric-50 text-electric">
                  <Building2 className="h-5 w-5" />
                </span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                  Activo
                </span>
              </div>
              <h2 className="mt-4 font-display text-base font-bold text-navy group-hover:text-electric">
                Perfil de empresa
              </h2>
              <p className="mt-2 text-sm text-navy/65">
                Logotipo, sector, descripción, provincia y datos verificables para candidatos.
              </p>
              <span className="mt-auto inline-flex items-center gap-1 pt-4 text-xs font-bold text-electric">
                Editar empresa
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>

            <Link
              to="/mis-vacantes"
              className="group flex flex-col rounded-2xl border border-electric/30 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-card"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-electric-50 text-electric">
                  <Briefcase className="h-5 w-5" />
                </span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                  {employerJobCount !== null
                    ? `${employerJobCount} ${employerJobCount === 1 ? 'vacante' : 'vacantes'}`
                    : 'Activo'}
                </span>
              </div>
              <h2 className="mt-4 font-display text-base font-bold text-navy group-hover:text-electric">
                Publicación de vacantes
              </h2>
              <p className="mt-2 text-sm text-navy/65">
                Crea, edita, pausa o cierra vacantes con requisitos obligatorios y deseables.
              </p>
              <span className="mt-auto inline-flex items-center gap-1 pt-4 text-xs font-bold text-electric">
                Administrar vacantes
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>

            <Link
              to="/descubrir"
              className="group flex flex-col rounded-2xl border border-electric/30 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-card"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-electric-50 text-electric">
                  <HeartHandshake className="h-5 w-5" />
                </span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                  Activo
                </span>
              </div>
              <h2 className="mt-4 font-display text-base font-bold text-navy group-hover:text-electric">
                Candidatos y Match
              </h2>
              <p className="mt-2 text-sm text-navy/65">
                Explora perfiles compatibles para cada vacante y genera coincidencias mutuas.
              </p>
              <span className="mt-auto inline-flex items-center gap-1 pt-4 text-xs font-bold text-electric">
                Descubrir talento
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>

            <Link
              to="/matches"
              className="group flex flex-col rounded-2xl border border-electric/30 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-card"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-electric-50 text-electric">
                  <MessageSquareLock className="h-5 w-5" />
                </span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                  {matchCount !== null ? `${matchCount} activos` : 'Activo'}
                </span>
              </div>
              <h2 className="mt-4 font-display text-base font-bold text-navy group-hover:text-electric">
                Chat con candidatos
              </h2>
              <p className="mt-2 text-sm text-navy/65">
                Mensajería privada desbloqueada únicamente después del match.
              </p>
              <span className="mt-auto inline-flex items-center gap-1 pt-4 text-xs font-bold text-electric">
                Abrir mensajes
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          </div>
        )}

        {role === 'admin' && (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: ShieldCheck,
                title: 'Usuarios y empresas',
                desc: 'Moderación de cuentas, verificación de empresas y control de roles.',
                to: '/admin?tab=usuarios',
              },
              {
                icon: Briefcase,
                title: 'Vacantes y categorías',
                desc: 'Supervisión de publicaciones activas y gestión del catálogo laboral.',
                to: '/admin?tab=vacantes',
              },
              {
                icon: HeartHandshake,
                title: 'Coincidencias y reportes',
                desc: 'Auditoría de matches y atención de reportes de seguridad.',
                to: '/admin?tab=reportes',
              },
              {
                icon: BarChart3,
                title: 'Estadísticas',
                desc: 'Métricas agregadas de crecimiento en Panamá por categoría y provincia.',
                to: '/admin?tab=estadisticas',
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.title}
                  to={card.to}
                  className="group flex flex-col rounded-2xl border border-electric/30 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-card"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-electric-50 text-electric">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                      Activo
                    </span>
                  </div>
                  <h2 className="mt-4 font-display text-base font-bold text-navy group-hover:text-electric">
                    {card.title}
                  </h2>
                  <p className="mt-2 text-sm text-navy/65">{card.desc}</p>
                  <span className="mt-auto inline-flex items-center gap-1 pt-4 text-xs font-bold text-electric">
                    Abrir módulo
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
