import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  GraduationCap,
  HeartPulse,
  Layers,
  Lock,
  MapPin,
  MessageSquareLock,
  PlusCircle,
  Search,
  Shield,
  Sparkles,
  Store,
  Truck,
  UserCheck,
  UtensilsCrossed,
  Wrench,
} from 'lucide-react';
import {
  countCoreOccupations,
  formatOccupationLabel,
  getOccupationsByCategory,
  OCCUPATION_CATEGORIES,
  PANAMA_PROVINCES,
  type OccupationCategoryId,
} from '../data/occupations';
import { isFirebaseConfigured } from '../lib/firebase';
import { fetchActiveJobs, formatSalaryRange } from '../lib/jobs';
import type { JobPosting } from '../types/models';

const CATEGORY_ICONS: Record<OccupationCategoryId, typeof Briefcase> = {
  administracion_finanzas: Briefcase,
  ventas_atencion: Store,
  transporte_logistica: Truck,
  construccion_tecnicos: Wrench,
  gastronomia_hoteleria: UtensilsCrossed,
  servicios_mantenimiento: Shield,
  salud: HeartPulse,
  educacion_tecnologia: GraduationCap,
  otra: PlusCircle,
};

export function HomePage() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [province, setProvince] = useState('');
  const [recentJobs, setRecentJobs] = useState<JobPosting[]>([]);
  const [jobsLoading, setJobsLoading] = useState<boolean>(isFirebaseConfigured);
  const [jobsError, setJobsError] = useState<string>('');

  const totalOccupations = countCoreOccupations();

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setJobsLoading(false);
      return;
    }
    let active = true;
    fetchActiveJobs({ maxResults: 6 })
      .then((jobs) => {
        if (active) {
          setRecentJobs(jobs);
          setJobsError('');
        }
      })
      .catch(() => {
        if (active) {
          setJobsError(
            'No fue posible consultar las vacantes en este momento. Verifica tu conexión y las reglas de Firestore.',
          );
        }
      })
      .finally(() => {
        if (active) setJobsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchTerm.trim()) params.set('q', searchTerm.trim());
    if (province) params.set('provincia', province);
    navigate(`/vacantes${params.toString() ? `?${params.toString()}` : ''}`);
  };

  return (
    <div>
      {/* HERO */}
      <section className="relative overflow-hidden bg-navy text-white">
        <div
          className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-electric/25 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 left-10 h-72 w-72 rounded-full bg-electric/15 blur-3xl"
          aria-hidden="true"
        />

        <div className="container-page relative py-16 md:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="space-y-7 lg:col-span-7">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-xs font-semibold tracking-wide text-electric-100">
                <Sparkles className="h-3.5 w-3.5 text-electric-400" />
                Panamá · Gratuito durante el lanzamiento · 100% Web
              </span>

              <h1 className="font-display text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
                El talento encuentra{' '}
                <span className="text-electric-400">su oportunidad.</span>
              </h1>

              <p className="max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg">
                Match Laboral conecta trabajadores y empleadores de Panamá mediante
                coincidencias mutuas. Descubre perfiles compatibles en los {totalOccupations}{' '}
                oficios y profesiones del país, revisa el porcentaje de compatibilidad y
                conversa en privado únicamente cuando exista match.
              </p>

              {/* Buscador de empleos */}
              <form
                onSubmit={handleSearch}
                className="rounded-2xl bg-white p-2.5 shadow-card sm:flex sm:items-center sm:gap-2"
                role="search"
                aria-label="Buscador de empleos"
              >
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy/45" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Buscar oficio, cargo o empresa..."
                    className="w-full rounded-xl bg-transparent py-3 pl-10 pr-3 text-sm text-navy placeholder:text-navy/45 focus:outline-none"
                  />
                </div>
                <div className="hidden h-7 w-px bg-navy/10 sm:block" aria-hidden="true" />
                <div className="relative mt-2 sm:mt-0 sm:w-48">
                  <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy/45" />
                  <select
                    value={province}
                    onChange={(e) => setProvince(e.target.value)}
                    aria-label="Filtrar por provincia"
                    className="w-full rounded-xl bg-transparent py-3 pl-9 pr-3 text-sm text-navy focus:outline-none"
                  >
                    <option value="">Todo Panamá</option>
                    {PANAMA_PROVINCES.map((prov) => (
                      <option key={prov} value={prov}>
                        {prov}
                      </option>
                    ))}
                  </select>
                </div>
                <button type="submit" className="btn-primary mt-2 w-full sm:mt-0 sm:w-auto">
                  Buscar
                </button>
              </form>

              {/* Botones principales de acción */}
              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  to="/acceso?modo=registro&rol=worker"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-electric px-7 py-3.5 text-sm font-bold tracking-wide text-white shadow-glow transition hover:bg-electric-600"
                >
                  <UserCheck className="h-4 w-4" />
                  BUSCO EMPLEO
                </Link>
                <Link
                  to="/acceso?modo=registro&rol=employer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-7 py-3.5 text-sm font-bold tracking-wide text-white backdrop-blur-sm transition hover:bg-white hover:text-navy"
                >
                  <Building2 className="h-4 w-4" />
                  NECESITO CONTRATAR
                </Link>
              </div>
            </div>

            {/* Vista ilustrativa del concepto Match */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-white/15 bg-white/[0.06] p-6 backdrop-blur-md">
                <div className="mb-4 flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-electric-200">
                    Cómo se ve una coincidencia
                  </span>
                  <span className="rounded-full bg-electric/20 px-3 py-1 text-xs font-bold text-electric-200">
                    Vista conceptual
                  </span>
                </div>

                <div className="space-y-4">
                  <div className="rounded-2xl bg-white p-5 text-navy shadow-card">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-electric">
                          Coincidencia mutua
                        </p>
                        <h2 className="mt-1 font-display text-lg font-bold">
                          Criterios de compatibilidad claros
                        </h2>
                      </div>
                      <span className="rounded-xl bg-electric-50 px-3 py-1.5 font-display text-base font-extrabold text-electric">
                        % Match
                      </span>
                    </div>
                    <ul className="mt-4 space-y-2.5 text-sm text-navy/80">
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-electric" />
                        Profesión u oficio (35%)
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-electric" />
                        Ubicación en Panamá (20%)
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-electric" />
                        Rango salarial esperado (20%)
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-electric" />
                        Requisitos y certificaciones (15%)
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-electric" />
                        Disponibilidad y horario (10%)
                      </li>
                    </ul>
                  </div>

                  <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-navy-800/80 px-4 py-3 text-xs text-white/80">
                    <Lock className="h-4 w-4 shrink-0 text-electric-400" />
                    El chat privado se habilita únicamente cuando ambas partes expresan interés.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CATEGORÍAS PROFESIONALES */}
      <section id="categorias" className="bg-navy-50/70 py-20">
        <div className="container-page">
          <div className="mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-widest text-electric">
                Catálogo Laboral de Panamá
              </p>
              <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">
                {totalOccupations} ocupaciones organizadas por categoría
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-navy/70 sm:text-base">
                El mismo catálogo centralizado potencia el perfil del trabajador, la
                publicación de vacantes y el motor de compatibilidad. Además, puedes
                registrar cualquier otra profesión u oficio.
              </p>
            </div>
            <Link to="/vacantes" className="btn-outline shrink-0">
              Explorar vacantes
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {OCCUPATION_CATEGORIES.map((category) => {
              const Icon = CATEGORY_ICONS[category.id];
              const items = getOccupationsByCategory(category.id);
              const preview = items.slice(0, 3).map((item) => item.label);
              const remaining = Math.max(0, items.length - preview.length);

              return (
                <Link
                  key={category.id}
                  to={`/vacantes?categoria=${encodeURIComponent(category.id)}`}
                  className="group flex flex-col rounded-2xl border border-navy/10 bg-white p-6 transition hover:-translate-y-0.5 hover:border-electric/40 hover:shadow-card"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-electric-50 text-electric transition group-hover:bg-electric group-hover:text-white">
                      <Icon className="h-6 w-6" />
                    </span>
                    <span className="rounded-full bg-navy-50 px-3 py-1 text-xs font-semibold text-navy/70">
                      {category.id === 'otra'
                        ? 'Campo abierto'
                        : `${items.length} ${items.length === 1 ? 'oficio' : 'oficios'}`}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-navy group-hover:text-electric">
                    {category.name}
                  </h3>
                  <p className="mt-1.5 text-sm text-navy/65">{category.description}</p>
                  <div className="mt-4 flex flex-wrap gap-1.5 pt-3 text-xs text-navy/75 border-t border-navy/5">
                    {preview.map((label) => (
                      <span
                        key={label}
                        className="rounded-lg bg-navy-50 px-2.5 py-1 font-medium"
                      >
                        {label}
                      </span>
                    ))}
                    {remaining > 0 && (
                      <span className="rounded-lg bg-electric-50 px-2.5 py-1 font-semibold text-electric">
                        +{remaining} más
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* VACANTES RECIENTES (Firestore real) */}
      <section id="vacantes-recientes" className="py-20">
        <div className="container-page">
          <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-electric">
                Publicaciones activas
              </p>
              <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">
                Vacantes recientes en Panamá
              </h2>
            </div>
            <Link to="/vacantes" className="btn-outline shrink-0">
              Ver todas las vacantes
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {jobsLoading ? (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((slot) => (
                <div
                  key={slot}
                  className="h-52 animate-pulse rounded-2xl border border-navy/10 bg-navy-50"
                />
              ))}
            </div>
          ) : jobsError ? (
            <div className="rounded-2xl border border-navy/10 bg-navy-50 p-8 text-center">
              <p className="text-sm font-medium text-navy/80">{jobsError}</p>
            </div>
          ) : recentJobs.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-navy/20 bg-navy-50/50 p-10 text-center">
              <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-electric-50 text-electric">
                <Briefcase className="h-7 w-7" />
              </span>
              <h3 className="mt-4 font-display text-xl font-bold text-navy">
                {isFirebaseConfigured
                  ? 'Aún no hay vacantes publicadas'
                  : 'Conecta Firebase para mostrar vacantes reales'}
              </h3>
              <p className="mx-auto mt-2 max-w-xl text-sm text-navy/70">
                {isFirebaseConfigured
                  ? 'Match Laboral no utiliza vacantes ficticias. Sé la primera empresa o empleador en publicar una oportunidad real en Panamá.'
                  : 'Completa las variables VITE_FIREBASE_* en el archivo .env y publica las reglas de Firestore para listar oportunidades en tiempo real.'}
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link to="/acceso?modo=registro&rol=employer" className="btn-primary">
                  NECESITO CONTRATAR
                </Link>
                <Link to="/acceso?modo=registro&rol=worker" className="btn-outline">
                  Registrar mi perfil
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {recentJobs.map((job) => (
                <Link
                  key={job.id}
                  to={`/vacantes/${job.id}`}
                  className="group flex flex-col rounded-2xl border border-navy/10 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-electric/40 hover:shadow-card"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-lg bg-electric-50 px-2.5 py-1 text-xs font-semibold text-electric">
                      {formatOccupationLabel(job.occupationId, job.customOccupation)}
                    </span>
                    <span className="text-xs font-medium text-navy/55">{job.availability}</span>
                  </div>
                  <h3 className="mt-4 font-display text-lg font-bold text-navy group-hover:text-electric">
                    {job.title}
                  </h3>
                  <p className="mt-1 text-sm font-medium text-navy/75">{job.companyName}</p>
                  <p className="mt-3 line-clamp-2 text-sm text-navy/65">{job.description}</p>
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-navy/10 pt-4 text-xs text-navy/70">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-electric" />
                      {job.province}
                    </span>
                    <span className="font-semibold text-navy">
                      {formatSalaryRange(job.salaryMin, job.salaryMax)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CÓMO FUNCIONA */}
      <section id="como-funciona" className="bg-navy py-20 text-white">
        <div className="container-page">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-electric-400">
              Proceso simple y directo
            </p>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              Cómo funciona Match Laboral
            </h2>
            <p className="mt-3 text-sm text-white/75 sm:text-base">
              Diseñado para ahorrar tiempo a trabajadores y empresas directamente desde el
              navegador.
            </p>
          </div>

          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {[
              {
                step: '01',
                title: 'Crea tu perfil o publica tu vacante',
                description:
                  'Selecciona tu ocupación dentro del catálogo de 35 oficios y profesiones de Panamá (o agrega otra), define ubicación, salario y requisitos.',
              },
              {
                step: '02',
                title: 'Descubre perfiles y expresa interés',
                description:
                  'Explora candidatos o vacantes con porcentaje de compatibilidad y explicación clara de cada criterio antes de dar interés.',
              },
              {
                step: '03',
                title: 'Haz Match y conversa en privado',
                description:
                  'Cuando el interés es mutuo se genera un Match válido y se habilita el chat privado para coordinar entrevistas de inmediato.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-white/10 bg-white/[0.05] p-7"
              >
                <span className="font-display text-3xl font-extrabold text-electric-400">
                  {item.step}
                </span>
                <h3 className="mt-4 font-display text-xl font-bold">{item.title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-white/75">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* VENTAJAS */}
      <section id="ventajas" className="py-20">
        <div className="container-page">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-electric">
              Por qué elegirnos
            </p>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">
              Ventajas de Match Laboral
            </h2>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Layers,
                title: 'Todos los oficios',
                description:
                  'Desde construcción, logística y gastronomía hasta administración, salud y tecnología.',
              },
              {
                icon: MessageSquareLock,
                title: 'Chat solo con match',
                description:
                  'Sin mensajes no deseados. Solo las coincidencias mutuas desbloquean la conversación privada.',
              },
              {
                icon: Clock,
                title: 'Acceso inmediato web',
                description:
                  'Funciona en computadoras, tabletas y teléfonos sin instalar aplicaciones ni ocupar espacio.',
              },
              {
                icon: Shield,
                title: 'Gratis en lanzamiento',
                description:
                  'Tanto trabajadores como empleadores pueden registrarse y empezar sin costo en la etapa inicial.',
              },
            ].map((benefit) => {
              const Icon = benefit.icon;
              return (
                <div
                  key={benefit.title}
                  className="rounded-2xl border border-navy/10 bg-white p-6"
                >
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-electric-50 text-electric">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 font-display text-base font-bold text-navy">
                    {benefit.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-navy/65">
                    {benefit.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA FINAL */}
      <section className="pb-20">
        <div className="container-page">
          <div className="flex flex-col items-start justify-between gap-8 rounded-3xl bg-electric px-8 py-12 text-white shadow-glow md:flex-row md:items-center md:px-14">
            <div className="max-w-xl">
              <h2 className="font-display text-3xl font-extrabold tracking-tight">
                Empieza hoy en Match Laboral
              </h2>
              <p className="mt-2 text-sm text-white/90 sm:text-base">
                Crea tu cuenta gratuita como trabajador o empleador y forma parte de la
                primera plataforma de coincidencias laborales de Panamá.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/acceso?modo=registro&rol=worker"
                className="inline-flex items-center justify-center rounded-xl bg-white px-6 py-3 text-sm font-bold text-navy transition hover:bg-navy-50"
              >
                BUSCO EMPLEO
              </Link>
              <Link
                to="/acceso?modo=registro&rol=employer"
                className="inline-flex items-center justify-center rounded-xl border border-white/40 bg-navy/20 px-6 py-3 text-sm font-bold text-white transition hover:bg-navy"
              >
                NECESITO CONTRATAR
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
