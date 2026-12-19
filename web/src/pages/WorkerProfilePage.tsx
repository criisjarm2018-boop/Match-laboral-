import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  ExternalLink,
  FileText,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { OccupationSelector } from '../components/OccupationSelector';
import { TagListInput } from '../components/TagListInput';
import { useAuth } from '../contexts/AuthContext';
import { OTHER_OCCUPATION_ID, PANAMA_PROVINCES } from '../data/occupations';
import {
  calculateWorkerProfileCompletion,
  fetchWorkerProfile,
  saveWorkerProfile,
} from '../lib/profiles';
import {
  deleteStorageFileByUrl,
  uploadUserAvatar,
  uploadWorkerResume,
} from '../lib/storage';
import type { AvailabilityType, WorkerProfile } from '../types/models';

const AVAILABILITY_OPTIONS: readonly AvailabilityType[] = [
  'Tiempo completo',
  'Medio tiempo',
  'Por turnos',
  'Fines de semana',
  'Por proyecto',
] as const;

export function WorkerProfilePage() {
  const { firebaseUser, account, refreshAccount } = useAuth();
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const resumeInputRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [avatarProgress, setAvatarProgress] = useState<number | null>(null);
  const [resumeProgress, setResumeProgress] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [fullName, setFullName] = useState(account?.fullName ?? '');
  const [photoURL, setPhotoURL] = useState(account?.photoURL ?? '');
  const [resumeURL, setResumeURL] = useState('');
  const [resumeFileName, setResumeFileName] = useState('');
  const [occupationId, setOccupationId] = useState(account?.occupationId ?? '');
  const [customOccupation, setCustomOccupation] = useState(account?.customOccupation ?? '');
  const [yearsExperience, setYearsExperience] = useState('0');
  const [summary, setSummary] = useState('');
  const [skills, setSkills] = useState<string[]>([]);
  const [certifications, setCertifications] = useState<string[]>([]);
  const [licenses, setLicenses] = useState<string[]>([]);
  const [availability, setAvailability] = useState<AvailabilityType>('Tiempo completo');
  const [expectedSalaryMin, setExpectedSalaryMin] = useState('');
  const [expectedSalaryMax, setExpectedSalaryMax] = useState('');
  const [province, setProvince] = useState(account?.province ?? 'Panamá');
  const [district, setDistrict] = useState('');
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    if (!firebaseUser) return;
    let mounted = true;
    setLoading(true);

    fetchWorkerProfile(firebaseUser.uid)
      .then((profile) => {
        if (!mounted) return;
        if (profile) {
          setFullName(profile.fullName || account?.fullName || '');
          setPhotoURL(profile.photoURL || account?.photoURL || '');
          setResumeURL(profile.resumeURL ?? '');
          setResumeFileName(profile.resumeFileName ?? '');
          setOccupationId(profile.occupationId || account?.occupationId || '');
          setCustomOccupation(profile.customOccupation ?? account?.customOccupation ?? '');
          setYearsExperience(String(profile.yearsExperience ?? 0));
          setSummary(profile.summary ?? '');
          setSkills(profile.skills ?? []);
          setCertifications(profile.certifications ?? []);
          setLicenses(profile.licenses ?? []);
          setAvailability(profile.availability ?? 'Tiempo completo');
          setExpectedSalaryMin(
            profile.expectedSalaryMin > 0 ? String(profile.expectedSalaryMin) : '',
          );
          setExpectedSalaryMax(
            profile.expectedSalaryMax && profile.expectedSalaryMax > 0
              ? String(profile.expectedSalaryMax)
              : '',
          );
          setProvince(profile.province || account?.province || 'Panamá');
          setDistrict(profile.district ?? '');
          setIsActive(profile.isActive ?? true);
        }
      })
      .catch(() => {
        if (mounted) {
          setError('No se pudo cargar tu perfil profesional desde Firestore.');
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [firebaseUser, account]);

  const draftProfile: WorkerProfile | null = firebaseUser
    ? {
        uid: firebaseUser.uid,
        fullName,
        photoURL: photoURL || undefined,
        resumeURL: resumeURL || undefined,
        resumeFileName: resumeFileName || undefined,
        occupationId,
        categoryId: 'otra',
        customOccupation: customOccupation || undefined,
        yearsExperience: Number(yearsExperience) || 0,
        summary,
        skills,
        certifications,
        licenses,
        availability,
        expectedSalaryMin: Number(expectedSalaryMin) || 0,
        expectedSalaryMax: Number(expectedSalaryMax) || undefined,
        province,
        district: district || undefined,
        isActive,
        updatedAt: null,
      }
    : null;

  const completion = calculateWorkerProfileCompletion(draftProfile);

  const handleAvatarUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !firebaseUser) return;

    setError('');
    setSuccess('');
    setAvatarProgress(0);

    try {
      const previousUrl = photoURL;
      const uploaded = await uploadUserAvatar(firebaseUser.uid, file, setAvatarProgress);
      setPhotoURL(uploaded.url);
      if (previousUrl && previousUrl !== uploaded.url) {
        void deleteStorageFileByUrl(previousUrl);
      }
      setSuccess('Fotografía subida correctamente. Guarda los cambios del perfil para confirmarla.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo subir la fotografía.');
    } finally {
      setAvatarProgress(null);
    }
  };

  const handleResumeUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !firebaseUser) return;

    setError('');
    setSuccess('');
    setResumeProgress(0);

    try {
      const previousUrl = resumeURL;
      const uploaded = await uploadWorkerResume(firebaseUser.uid, file, setResumeProgress);
      setResumeURL(uploaded.url);
      setResumeFileName(uploaded.fileName);
      if (previousUrl && previousUrl !== uploaded.url) {
        void deleteStorageFileByUrl(previousUrl);
      }
      setSuccess('Currículum subido correctamente. Guarda los cambios del perfil para confirmarlo.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo subir el currículum.');
    } finally {
      setResumeProgress(null);
    }
  };

  const handleRemoveResume = async () => {
    const previousUrl = resumeURL;
    setResumeURL('');
    setResumeFileName('');
    if (previousUrl) {
      await deleteStorageFileByUrl(previousUrl);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;

    setError('');
    setSuccess('');

    if (!occupationId) {
      setError('Selecciona tu profesión u oficio principal.');
      return;
    }
    if (occupationId === OTHER_OCCUPATION_ID && !customOccupation.trim()) {
      setError('Especifica tu profesión u oficio personalizado.');
      return;
    }
    const minSalary = Number(expectedSalaryMin) || 0;
    const maxSalary = expectedSalaryMax ? Number(expectedSalaryMax) : undefined;
    if (maxSalary !== undefined && maxSalary < minSalary) {
      setError('El salario máximo esperado no puede ser menor al salario mínimo.');
      return;
    }

    setSaving(true);
    try {
      await saveWorkerProfile(firebaseUser.uid, {
        fullName,
        photoURL: photoURL || undefined,
        resumeURL: resumeURL || undefined,
        resumeFileName: resumeFileName || undefined,
        occupationId,
        customOccupation,
        yearsExperience: Number(yearsExperience) || 0,
        summary,
        skills,
        certifications,
        licenses,
        availability,
        expectedSalaryMin: minSalary,
        expectedSalaryMax: maxSalary,
        province,
        district,
        isActive,
      });
      await refreshAccount();
      setSuccess('Tu perfil profesional se guardó correctamente.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar tu perfil.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center">
        <div className="flex items-center gap-3 text-sm font-medium text-navy/70">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-electric border-t-transparent" />
          Cargando tu perfil profesional...
        </div>
      </div>
    );
  }

  return (
    <div className="bg-navy-50/50 py-10 md:py-12">
      <div className="container-page max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              to="/panel"
              className="mb-2 inline-flex items-center gap-1.5 text-sm font-semibold text-electric hover:underline"
            >
              <ArrowLeft className="h-4 w-4" />
              Volver al panel
            </Link>
            <h1 className="font-display text-3xl font-extrabold text-navy">
              Mi perfil profesional
            </h1>
            <p className="mt-1 text-sm text-navy/70">
              Completa tus datos para recibir coincidencias precisas con vacantes en Panamá.
            </p>
          </div>

          <div className="min-w-[200px] rounded-2xl border border-navy/10 bg-white px-5 py-3.5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-semibold text-navy/70">
              <span>Perfil completado</span>
              <span className="text-electric">{completion}%</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-navy-50">
              <div
                className="h-full rounded-full bg-electric transition-all"
                style={{ width: `${completion}%` }}
              />
            </div>
          </div>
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

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Fotografía y visibilidad */}
          <section className="rounded-3xl border border-navy/10 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="font-display text-lg font-bold text-navy">Identidad y fotografía</h2>
            <div className="mt-5 flex flex-col gap-6 sm:flex-row sm:items-center">
              <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-navy/10 bg-navy-50">
                {photoURL ? (
                  <img
                    src={photoURL}
                    alt={fullName || 'Foto de perfil'}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center font-display text-2xl font-bold text-navy/40">
                    {(fullName || 'ML').slice(0, 2).toUpperCase()}
                  </div>
                )}
              </div>

              <div className="space-y-2.5">
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    disabled={avatarProgress !== null}
                    className="btn-outline px-4 py-2.5"
                  >
                    <Camera className="h-4 w-4" />
                    {avatarProgress !== null ? `Subiendo ${avatarProgress}%...` : 'Subir foto'}
                  </button>
                  {photoURL && (
                    <button
                      type="button"
                      onClick={() => setPhotoURL('')}
                      className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-medium text-red-700 transition hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                      Quitar
                    </button>
                  )}
                </div>
                <p className="text-xs text-navy/55">
                  Formatos JPG, PNG o WebP. Tamaño máximo 2 MB (almacenado en Firebase Storage).
                </p>
              </div>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="wp-name" className="mb-1.5 block text-sm font-medium text-navy">
                  Nombre completo <span className="text-electric">*</span>
                </label>
                <input
                  id="wp-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="input-field"
                />
              </div>

              <div>
                <label htmlFor="wp-active" className="mb-1.5 block text-sm font-medium text-navy">
                  Visibilidad ante empleadores
                </label>
                <select
                  id="wp-active"
                  value={isActive ? 'active' : 'hidden'}
                  onChange={(e) => setIsActive(e.target.value === 'active')}
                  className="input-field"
                >
                  <option value="active">Activo (visible para coincidencias)</option>
                  <option value="hidden">Oculto temporalmente</option>
                </select>
              </div>
            </div>
          </section>

          {/* Ocupación y experiencia */}
          <section className="space-y-4 rounded-3xl border border-navy/10 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="font-display text-lg font-bold text-navy">
              Profesión, experiencia y resumen
            </h2>

            <OccupationSelector
              idPrefix="wp-occupation"
              occupationId={occupationId}
              customOccupation={customOccupation}
              onOccupationChange={setOccupationId}
              onCustomOccupationChange={setCustomOccupation}
              required
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="wp-exp" className="mb-1.5 block text-sm font-medium text-navy">
                  Años de experiencia
                </label>
                <input
                  id="wp-exp"
                  type="number"
                  min={0}
                  max={60}
                  value={yearsExperience}
                  onChange={(e) => setYearsExperience(e.target.value)}
                  className="input-field"
                />
              </div>

              <div>
                <label htmlFor="wp-availability" className="mb-1.5 block text-sm font-medium text-navy">
                  Disponibilidad
                </label>
                <select
                  id="wp-availability"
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
            </div>

            <div>
              <label htmlFor="wp-summary" className="mb-1.5 block text-sm font-medium text-navy">
                Resumen profesional
              </label>
              <textarea
                id="wp-summary"
                rows={4}
                maxLength={1000}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Describe brevemente tu experiencia, logros principales y el tipo de oportunidad que buscas..."
                className="input-field resize-y"
              />
            </div>
          </section>

          {/* Habilidades, certificaciones y licencias */}
          <section className="space-y-5 rounded-3xl border border-navy/10 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="font-display text-lg font-bold text-navy">
              Habilidades, certificaciones y licencias
            </h2>

            <TagListInput
              id="wp-skills"
              label="Habilidades clave"
              placeholder="Ej. Excel, atención al cliente, soldadura MIG..."
              values={skills}
              onChange={setSkills}
              helperText="Presiona Enter o Agregar para añadir cada habilidad."
              variant="electric"
            />

            <TagListInput
              id="wp-certs"
              label="Certificaciones y carnés"
              placeholder="Ej. Carnet blanco, Carnet verde, Idoneidad, INADEH..."
              values={certifications}
              onChange={setCertifications}
              variant="navy"
            />

            <TagListInput
              id="wp-licenses"
              label="Licencias de conducir u operativas"
              placeholder="Ej. Licencia tipo C, D, F, Montacargas..."
              values={licenses}
              onChange={setLicenses}
              variant="default"
            />
          </section>

          {/* Ubicación y salario esperado */}
          <section className="space-y-4 rounded-3xl border border-navy/10 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="font-display text-lg font-bold text-navy">
              Ubicación y expectativa salarial
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="wp-province" className="mb-1.5 block text-sm font-medium text-navy">
                  Provincia <span className="text-electric">*</span>
                </label>
                <select
                  id="wp-province"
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
                <label htmlFor="wp-district" className="mb-1.5 block text-sm font-medium text-navy">
                  Distrito o corregimiento
                </label>
                <input
                  id="wp-district"
                  type="text"
                  maxLength={80}
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  placeholder="Ej. San Miguelito, Bella Vista, David..."
                  className="input-field"
                />
              </div>

              <div>
                <label htmlFor="wp-sal-min" className="mb-1.5 block text-sm font-medium text-navy">
                  Salario esperado mínimo (USD / mes)
                </label>
                <input
                  id="wp-sal-min"
                  type="number"
                  min={0}
                  step={50}
                  value={expectedSalaryMin}
                  onChange={(e) => setExpectedSalaryMin(e.target.value)}
                  placeholder="Ej. 750"
                  className="input-field"
                />
              </div>

              <div>
                <label htmlFor="wp-sal-max" className="mb-1.5 block text-sm font-medium text-navy">
                  Salario esperado máximo (opcional)
                </label>
                <input
                  id="wp-sal-max"
                  type="number"
                  min={0}
                  step={50}
                  value={expectedSalaryMax}
                  onChange={(e) => setExpectedSalaryMax(e.target.value)}
                  placeholder="Ej. 1100"
                  className="input-field"
                />
              </div>
            </div>
          </section>

          {/* Currículum */}
          <section className="space-y-4 rounded-3xl border border-navy/10 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="font-display text-lg font-bold text-navy">Currículum (CV)</h2>
            <p className="text-sm text-navy/65">
              Adjunta tu hoja de vida en formato PDF, DOC o DOCX (máximo 5 MB). Solo usuarios
              autenticados autorizados podrán consultarla.
            </p>

            <input
              ref={resumeInputRef}
              type="file"
              accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={handleResumeUpload}
              className="hidden"
            />

            {resumeURL ? (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-electric/25 bg-electric-50 p-4">
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white text-electric">
                    <FileText className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-navy">
                      {resumeFileName || 'Currículum adjunto'}
                    </p>
                    <a
                      href={resumeURL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-electric hover:underline"
                    >
                      Abrir documento
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => resumeInputRef.current?.click()}
                    disabled={resumeProgress !== null}
                    className="btn-outline px-4 py-2"
                  >
                    Reemplazar
                  </button>
                  <button
                    type="button"
                    onClick={handleRemoveResume}
                    className="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                    Eliminar
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => resumeInputRef.current?.click()}
                disabled={resumeProgress !== null}
                className="flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-navy/20 bg-navy-50/50 px-6 py-8 text-center transition hover:border-electric hover:bg-electric-50/40"
              >
                <Upload className="h-6 w-6 text-electric" />
                <span className="text-sm font-semibold text-navy">
                  {resumeProgress !== null
                    ? `Subiendo currículum (${resumeProgress}%)...`
                    : 'Seleccionar archivo de currículum (PDF, DOC o DOCX)'}
                </span>
                <span className="text-xs text-navy/55">Máximo 5 MB</span>
              </button>
            )}
          </section>

          <div className="flex flex-wrap items-center justify-end gap-3">
            <Link to="/panel" className="btn-outline">
              Cancelar
            </Link>
            <button type="submit" disabled={saving} className="btn-primary px-8">
              <Save className="h-4 w-4" />
              {saving ? 'Guardando...' : 'Guardar perfil'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
