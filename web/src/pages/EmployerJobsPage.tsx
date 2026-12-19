import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  MapPin,
  PauseCircle,
  Pencil,
  PlayCircle,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { OccupationSelector } from '../components/OccupationSelector';
import { TagListInput } from '../components/TagListInput';
import { useAuth } from '../contexts/AuthContext';
import {
  formatOccupationLabel,
  OTHER_OCCUPATION_ID,
  PANAMA_PROVINCES,
} from '../data/occupations';
import {
  createJobPosting,
  deleteJobPosting,
  fetchEmployerJobs,
  formatSalaryRange,
  JOB_STATUS_LABELS,
  updateJobPosting,
  updateJobStatus,
} from '../lib/jobs';
import type { AvailabilityType, JobPosting, JobStatus } from '../types/models';

const AVAILABILITY_OPTIONS: readonly AvailabilityType[] = [
  'Tiempo completo',
  'Medio tiempo',
  'Por turnos',
  'Fines de semana',
  'Por proyecto',
] as const;

const STATUS_BADGE_CLASS: Record<JobStatus, string> = {
  active: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  draft: 'bg-navy-50 text-navy/75 border-navy/15',
  paused: 'bg-amber-50 text-amber-800 border-amber-200',
  closed: 'bg-red-50 text-red-700 border-red-200',
};

export function EmployerJobsPage() {
  const { firebaseUser, account } = useAuth();
  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingJobId, setEditingJobId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [companyName, setCompanyName] = useState(account?.companyName || account?.fullName || '');
  const [occupationId, setOccupationId] = useState('');
  const [customOccupation, setCustomOccupation] = useState('');
  const [description, setDescription] = useState('');
  const [requiredCriteria, setRequiredCriteria] = useState<string[]>([]);
  const [desiredCriteria, setDesiredCriteria] = useState<string[]>([]);
  const [salaryMin, setSalaryMin] = useState('');
  const [salaryMax, setSalaryMax] = useState('');
  const [schedule, setSchedule] = useState('Lunes a viernes, 8:00 a.m. – 5:00 p.m.');
  const [availability, setAvailability] = useState<AvailabilityType>('Tiempo completo');
  const [province, setProvince] = useState(account?.province ?? 'Panamá');
  const [district, setDistrict] = useState('');
  const [status, setStatus] = useState<JobStatus>('active');

  const loadJobs = useCallback(async () => {
    if (!firebaseUser) return;
    setLoading(true);
    try {
      const list = await fetchEmployerJobs(firebaseUser.uid);
      setJobs(list);
    } catch {
      setError('No se pudieron cargar tus vacantes desde Firestore.');
    } finally {
      setLoading(false);
    }
  }, [firebaseUser]);

  useEffect(() => {
    void loadJobs();
  }, [loadJobs]);

  const resetForm = () => {
    setEditingJobId(null);
    setTitle('');
    setCompanyName(account?.companyName || account?.fullName || '');
    setOccupationId('');
    setCustomOccupation('');
    setDescription('');
    setRequiredCriteria([]);
    setDesiredCriteria([]);
    setSalaryMin('');
    setSalaryMax('');
    setSchedule('Lunes a viernes, 8:00 a.m. – 5:00 p.m.');
    setAvailability('Tiempo completo');
    setProvince(account?.province ?? 'Panamá');
    setDistrict('');
    setStatus('active');
  };

  const openCreateForm = () => {
    resetForm();
    setError('');
    setSuccess('');
    setFormOpen(true);
  };

  const openEditForm = (job: JobPosting) => {
    setEditingJobId(job.id);
    setTitle(job.title);
    setCompanyName(job.companyName);
    setOccupationId(job.occupationId);
    setCustomOccupation(job.customOccupation ?? '');
    setDescription(job.description);
    setRequiredCriteria(job.requiredCriteria ?? []);
    setDesiredCriteria(job.desiredCriteria ?? []);
    setSalaryMin(String(job.salaryMin));
    setSalaryMax(job.salaryMax ? String(job.salaryMax) : '');
    setSchedule(job.schedule);
    setAvailability(job.availability);
    setProvince(job.province);
    setDistrict(job.district ?? '');
    setStatus(job.status);
    setError('');
    setSuccess('');
    setFormOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;

    setError('');
    setSuccess('');

    if (!occupationId) {
      setError('Selecciona la profesión u oficio de la vacante.');
      return;
    }
    if (occupationId === OTHER_OCCUPATION_ID && !customOccupation.trim()) {
      setError('Especifica la profesión u oficio personalizado.');
      return;
    }

    const minSal = Number(salaryMin) || 0;
    const maxSal = salaryMax ? Number(salaryMax) : undefined;
    if (maxSal !== undefined && maxSal < minSal) {
      setError('El salario máximo no puede ser menor al salario mínimo.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        employerId: firebaseUser.uid,
        companyName: companyName.trim() || account?.companyName || account?.fullName || 'Empleador',
        title,
        occupationId,
        customOccupation,
        description,
        requiredCriteria,
        desiredCriteria,
        salaryMin: minSal,
        salaryMax: maxSal,
        schedule,
        availability,
        province,
        district,
        status,
      };

      if (editingJobId) {
        await updateJobPosting(editingJobId, payload);
        setSuccess('La vacante se actualizó correctamente.');
      } else {
        await createJobPosting(payload);
        setSuccess('La vacante se publicó correctamente en Firestore.');
      }

      setFormOpen(false);
      resetForm();
      await loadJobs();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar la vacante.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (job: JobPosting) => {
    setError('');
    const nextStatus: JobStatus = job.status === 'active' ? 'paused' : 'active';
    try {
      await updateJobStatus(job.id, nextStatus);
      setJobs((prev) =>
        prev.map((item) => (item.id === job.id ? { ...item, status: nextStatus } : item)),
      );
    } catch {
      setError('No se pudo cambiar el estado de la vacante.');
    }
  };

  const handleDelete = async (job: JobPosting) => {
    const confirmed = window.confirm(
      `¿Eliminar permanentemente la vacante "${job.title}"? Esta acción no se puede deshacer.`,
    );
    if (!confirmed) return;

    setError('');
    try {
      await deleteJobPosting(job.id);
      setJobs((prev) => prev.filter((item) => item.id !== job.id));
      setSuccess('Vacante eliminada.');
    } catch {
      setError('No se pudo eliminar la vacante.');
    }
  };

  return (
    <div className="bg-navy-50/50 py-10 md:py-12">
      <div className="container-page space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Link
              to="/panel"
              className="mb-2 inline-flex items-center gap-1.5 text-sm font-semibold text-electric hover:underline"
            >
              <ArrowLeft className="h-4 w-4" />
              Volver al panel
            </Link>
            <h1 className="font-display text-3xl font-extrabold text-navy">
              Mis vacantes publicadas
            </h1>
            <p className="mt-1 text-sm text-navy/70">
              Crea y administra oportunidades laborales reales utilizando el catálogo de Panamá.
            </p>
          </div>

          {!formOpen && (
            <button type="button" onClick={openCreateForm} className="btn-primary">
              <Plus className="h-4 w-4" />
              Publicar vacante
            </button>
          )}
        </div>

        {error && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {formOpen && (
          <form
            onSubmit={handleSubmit}
            className="space-y-6 rounded-3xl border border-navy/10 bg-white p-6 shadow-card sm:p-8"
          >
            <div className="flex items-center justify-between gap-3 border-b border-navy/10 pb-4">
              <h2 className="font-display text-xl font-bold text-navy">
                {editingJobId ? 'Editar vacante' : 'Nueva vacante laboral'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setFormOpen(false);
                  resetForm();
                }}
                aria-label="Cerrar formulario"
                className="rounded-lg p-2 text-navy/60 hover:bg-navy-50 hover:text-navy"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="job-title" className="mb-1.5 block text-sm font-medium text-navy">
                  Título de la vacante <span className="text-electric">*</span>
                </label>
                <input
                  id="job-title"
                  type="text"
                  required
                  minLength={3}
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ej. Técnico en aire acondicionado residencial"
                  className="input-field"
                />
              </div>

              <div>
                <label htmlFor="job-company" className="mb-1.5 block text-sm font-medium text-navy">
                  Nombre de empresa o empleador <span className="text-electric">*</span>
                </label>
                <input
                  id="job-company"
                  type="text"
                  required
                  maxLength={120}
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="input-field"
                />
              </div>
            </div>

            <OccupationSelector
              idPrefix="job-occupation"
              occupationId={occupationId}
              customOccupation={customOccupation}
              onOccupationChange={setOccupationId}
              onCustomOccupationChange={setCustomOccupation}
              label="Profesión u oficio requerido"
              required
            />

            <div>
              <label htmlFor="job-desc" className="mb-1.5 block text-sm font-medium text-navy">
                Descripción y funciones <span className="text-electric">*</span>
              </label>
              <textarea
                id="job-desc"
                rows={4}
                required
                minLength={15}
                maxLength={2000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Explica las responsabilidades principales, ambiente de trabajo y beneficios..."
                className="input-field resize-y"
              />
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
              <TagListInput
                id="job-req"
                label="Requisitos obligatorios"
                placeholder="Ej. Licencia tipo D, Carnet blanco..."
                values={requiredCriteria}
                onChange={setRequiredCriteria}
                helperText="Se usan para calcular la compatibilidad con cada candidato."
                variant="navy"
              />

              <TagListInput
                id="job-des"
                label="Requisitos deseables"
                placeholder="Ej. Inglés básico, experiencia en PH..."
                values={desiredCriteria}
                onChange={setDesiredCriteria}
                variant="electric"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label htmlFor="job-sal-min" className="mb-1.5 block text-sm font-medium text-navy">
                  Salario mínimo (USD / mes) <span className="text-electric">*</span>
                </label>
                <input
                  id="job-sal-min"
                  type="number"
                  required
                  min={0}
                  step={50}
                  value={salaryMin}
                  onChange={(e) => setSalaryMin(e.target.value)}
                  placeholder="Ej. 800"
                  className="input-field"
                />
              </div>

              <div>
                <label htmlFor="job-sal-max" className="mb-1.5 block text-sm font-medium text-navy">
                  Salario máximo (opcional)
                </label>
                <input
                  id="job-sal-max"
                  type="number"
                  min={0}
                  step={50}
                  value={salaryMax}
                  onChange={(e) => setSalaryMax(e.target.value)}
                  placeholder="Ej. 1200"
                  className="input-field"
                />
              </div>

              <div>
                <label htmlFor="job-availability" className="mb-1.5 block text-sm font-medium text-navy">
                  Modalidad / disponibilidad
                </label>
                <select
                  id="job-availability"
                  value={availability}
                  onChange={(e) => setAvailability(e.target.value as AvailabilityType)}
                  className="input-field"
                >
                  {AVAILABILITY_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="job-province" className="mb-1.5 block text-sm font-medium text-navy">
                  Provincia <span className="text-electric">*</span>
                </label>
                <select
                  id="job-province"
                  value={province}
                  onChange={(e) => setProvince(e.target.value)}
                  required
                  className="input-field"
                >
                  {PANAMA_PROVINCES.map((prov) => (
                    <option key={prov} value={prov}>
                      {prov}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="job-district" className="mb-1.5 block text-sm font-medium text-navy">
                  Distrito o zona
                </label>
                <input
                  id="job-district"
                  type="text"
                  maxLength={80}
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  placeholder="Ej. Costa del Este, Arraiján..."
                  className="input-field"
                />
              </div>

              <div>
                <label htmlFor="job-status" className="mb-1.5 block text-sm font-medium text-navy">
                  Estado de publicación
                </label>
                <select
                  id="job-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as JobStatus)}
                  className="input-field"
                >
                  <option value="active">Activa (visible públicamente)</option>
                  <option value="draft">Borrador (solo visible para ti)</option>
                  {editingJobId && <option value="paused">Pausada</option>}
                  {editingJobId && <option value="closed">Cerrada</option>}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="job-schedule" className="mb-1.5 block text-sm font-medium text-navy">
                Horario laboral <span className="text-electric">*</span>
              </label>
              <input
                id="job-schedule"
                type="text"
                required
                maxLength={140}
                value={schedule}
                onChange={(e) => setSchedule(e.target.value)}
                className="input-field"
              />
            </div>

            <div className="flex flex-wrap justify-end gap-3 border-t border-navy/10 pt-5">
              <button
                type="button"
                onClick={() => {
                  setFormOpen(false);
                  resetForm();
                }}
                className="btn-outline"
              >
                Cancelar
              </button>
              <button type="submit" disabled={saving} className="btn-primary px-8">
                <Save className="h-4 w-4" />
                {saving
                  ? 'Guardando...'
                  : editingJobId
                    ? 'Actualizar vacante'
                    : 'Publicar vacante'}
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <div className="grid gap-4 md:grid-cols-2">
            {[1, 2].map((slot) => (
              <div
                key={slot}
                className="h-48 animate-pulse rounded-2xl border border-navy/10 bg-white"
              />
            ))}
          </div>
        ) : jobs.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-navy/20 bg-white p-12 text-center">
            <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-electric-50 text-electric">
              <Briefcase className="h-7 w-7" />
            </span>
            <h2 className="mt-4 font-display text-xl font-bold text-navy">
              Aún no has publicado vacantes
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-navy/65">
              Publica tu primera oportunidad laboral para empezar a encontrar candidatos
              compatibles en Panamá.
            </p>
            {!formOpen && (
              <button type="button" onClick={openCreateForm} className="btn-primary mt-6">
                <Plus className="h-4 w-4" />
                Crear mi primera vacante
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {jobs.map((job) => (
              <article
                key={job.id}
                className="flex flex-col rounded-2xl border border-navy/10 bg-white p-6 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <span className="rounded-lg bg-electric-50 px-2.5 py-1 text-xs font-semibold text-electric">
                    {formatOccupationLabel(job.occupationId, job.customOccupation)}
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${STATUS_BADGE_CLASS[job.status]}`}
                  >
                    {JOB_STATUS_LABELS[job.status]}
                  </span>
                </div>

                <h3 className="mt-3 font-display text-lg font-bold text-navy">{job.title}</h3>
                <p className="mt-1 text-xs text-navy/60">
                  {job.companyName} · {job.availability} · {job.schedule}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-navy/75">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-electric" />
                    {job.province}
                    {job.district ? `, ${job.district}` : ''}
                  </span>
                  <span className="font-semibold text-navy">
                    {formatSalaryRange(job.salaryMin, job.salaryMax)}
                  </span>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-navy/10 pt-4">
                  <Link
                    to={`/vacantes/${job.id}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-navy/15 px-3 py-2 text-xs font-semibold text-navy transition hover:border-electric hover:text-electric"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Ver
                  </Link>
                  <button
                    type="button"
                    onClick={() => openEditForm(job)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-navy/15 px-3 py-2 text-xs font-semibold text-navy transition hover:border-electric hover:text-electric"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleStatus(job)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-navy/15 px-3 py-2 text-xs font-semibold text-navy transition hover:border-electric hover:text-electric"
                  >
                    {job.status === 'active' ? (
                      <>
                        <PauseCircle className="h-3.5 w-3.5" />
                        Pausar
                      </>
                    ) : (
                      <>
                        <PlayCircle className="h-3.5 w-3.5" />
                        Activar
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(job)}
                    className="ml-auto inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Eliminar
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
