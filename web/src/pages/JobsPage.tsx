import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Briefcase, Filter, MapPin, Search, X } from 'lucide-react';
import { OccupationSelector } from '../components/OccupationSelector';
import {
  formatOccupationLabel,
  OCCUPATION_CATEGORIES,
  PANAMA_PROVINCES,
  type OccupationCategoryId,
} from '../data/occupations';
import { isFirebaseConfigured } from '../lib/firebase';
import { fetchActiveJobs, formatSalaryRange } from '../lib/jobs';
import type { JobPosting } from '../types/models';

export function JobsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const [categoryId, setCategoryId] = useState<OccupationCategoryId | ''>(
    (searchParams.get('categoria') as OccupationCategoryId | null) ?? '',
  );
  const [occupationId, setOccupationId] = useState(searchParams.get('ocupacion') ?? '');
  const [customOccupation, setCustomOccupation] = useState('');
  const [province, setProvince] = useState(searchParams.get('provincia') ?? '');

  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [loading, setLoading] = useState(isFirebaseConfigured);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    fetchActiveJobs({
      categoryId,
      occupationId,
      province,
      search,
      maxResults: 40,
    })
      .then((results) => {
        if (active) {
          setJobs(results);
          setError('');
        }
      })
      .catch(() => {
        if (active) {
          setError('No se pudieron cargar las vacantes. Verifica la configuración de Firestore.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [categoryId, occupationId, province, search]);

  const handleApplySearch = (e: FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (search.trim()) params.set('q', search.trim());
    if (categoryId) params.set('categoria', categoryId);
    if (occupationId) params.set('ocupacion', occupationId);
    if (province) params.set('provincia', province);
    setSearchParams(params);
  };

  const clearFilters = () => {
    setSearch('');
    setCategoryId('');
    setOccupationId('');
    setCustomOccupation('');
    setProvince('');
    setSearchParams({});
  };

  const hasFilters = Boolean(search || categoryId || occupationId || province);

  return (
    <div className="bg-navy-50/50 py-12">
      <div className="container-page">
        <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-electric">
              Oportunidades en Panamá
            </p>
            <h1 className="mt-1 font-display text-3xl font-extrabold text-navy sm:text-4xl">
              Explorar vacantes
            </h1>
          </div>
          <Link to="/acceso?modo=registro&rol=employer" className="btn-primary">
            Publicar una vacante
          </Link>
        </div>

        <form
          onSubmit={handleApplySearch}
          className="mb-8 rounded-3xl border border-navy/10 bg-white p-5 shadow-sm sm:p-6"
        >
          <div className="mb-4 flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-navy">
              <Filter className="h-4 w-4 text-electric" />
              Filtros de búsqueda
            </span>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 text-xs font-semibold text-electric hover:underline"
              >
                <X className="h-3.5 w-3.5" />
                Limpiar filtros
              </button>
            )}
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="jobs-search" className="mb-1.5 block text-sm font-medium text-navy">
                Palabra clave
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy/45" />
                <input
                  id="jobs-search"
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cargo, empresa o habilidad"
                  className="input-field pl-10"
                />
              </div>
            </div>

            <div>
              <label htmlFor="jobs-category" className="mb-1.5 block text-sm font-medium text-navy">
                Categoría
              </label>
              <select
                id="jobs-category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value as OccupationCategoryId | '')}
                className="input-field"
              >
                <option value="">Todas las categorías</option>
                {OCCUPATION_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <OccupationSelector
              idPrefix="jobs-occupation"
              occupationId={occupationId}
              customOccupation={customOccupation}
              onOccupationChange={setOccupationId}
              onCustomOccupationChange={setCustomOccupation}
              includeAllOption
              label="Ocupación"
            />

            <div>
              <label htmlFor="jobs-province" className="mb-1.5 block text-sm font-medium text-navy">
                Provincia
              </label>
              <select
                id="jobs-province"
                value={province}
                onChange={(e) => setProvince(e.target.value)}
                className="input-field"
              >
                <option value="">Todo Panamá</option>
                {PANAMA_PROVINCES.map((prov) => (
                  <option key={prov} value={prov}>
                    {prov}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </form>

        {loading ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((slot) => (
              <div
                key={slot}
                className="h-52 animate-pulse rounded-2xl border border-navy/10 bg-white"
              />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-800">
            {error}
          </div>
        ) : jobs.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-navy/20 bg-white p-12 text-center">
            <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-electric-50 text-electric">
              <Briefcase className="h-7 w-7" />
            </span>
            <h2 className="mt-4 font-display text-xl font-bold text-navy">
              {isFirebaseConfigured
                ? 'No se encontraron vacantes activas'
                : 'Firebase no está conectado aún'}
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-sm text-navy/70">
              {isFirebaseConfigured
                ? hasFilters
                  ? 'Prueba ajustando los filtros o limpiando la búsqueda.'
                  : 'Aún no hay vacantes publicadas en Firestore. Regístrate como empleador para crear la primera oportunidad real.'
                : 'Configura tus variables VITE_FIREBASE_* en .env para consultar y filtrar vacantes reales de Firestore.'}
            </p>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {jobs.map((job) => (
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
                <h2 className="mt-4 font-display text-lg font-bold text-navy group-hover:text-electric">
                  {job.title}
                </h2>
                <p className="mt-1 text-sm font-medium text-navy/75">{job.companyName}</p>
                <p className="mt-3 line-clamp-3 text-sm text-navy/65">{job.description}</p>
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
    </div>
  );
}
