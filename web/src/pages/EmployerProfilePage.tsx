import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  Building2,
  Camera,
  CheckCircle2,
  Save,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { PANAMA_PROVINCES } from '../data/occupations';
import { fetchEmployerProfile, saveEmployerProfile } from '../lib/profiles';
import { deleteStorageFileByUrl, uploadCompanyLogo } from '../lib/storage';
import type { EmployerAccountType } from '../types/models';

export function EmployerProfilePage() {
  const { firebaseUser, account, refreshAccount } = useAuth();
  const logoInputRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [logoProgress, setLogoProgress] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [accountType, setAccountType] = useState<EmployerAccountType>(
    account?.employerType ?? 'company',
  );
  const [displayName, setDisplayName] = useState(account?.fullName ?? '');
  const [companyName, setCompanyName] = useState(account?.companyName ?? '');
  const [industry, setIndustry] = useState('');
  const [logoURL, setLogoURL] = useState(account?.photoURL ?? '');
  const [description, setDescription] = useState('');
  const [province, setProvince] = useState(account?.province ?? 'Panamá');
  const [website, setWebsite] = useState('');
  const [verified, setVerified] = useState(false);

  useEffect(() => {
    if (!firebaseUser) return;
    let mounted = true;
    setLoading(true);

    fetchEmployerProfile(firebaseUser.uid)
      .then((profile) => {
        if (!mounted) return;
        if (profile) {
          setAccountType(profile.accountType ?? account?.employerType ?? 'company');
          setDisplayName(profile.displayName || account?.fullName || '');
          setCompanyName(profile.companyName ?? account?.companyName ?? '');
          setIndustry(profile.industry ?? '');
          setLogoURL(profile.logoURL ?? account?.photoURL ?? '');
          setDescription(profile.description ?? '');
          setProvince(profile.province || account?.province || 'Panamá');
          setWebsite(profile.website ?? '');
          setVerified(Boolean(profile.verified));
        }
      })
      .catch(() => {
        if (mounted) {
          setError('No se pudo cargar el perfil del empleador desde Firestore.');
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [firebaseUser, account]);

  const handleLogoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !firebaseUser) return;

    setError('');
    setSuccess('');
    setLogoProgress(0);

    try {
      const previousUrl = logoURL;
      const uploaded = await uploadCompanyLogo(firebaseUser.uid, file, setLogoProgress);
      setLogoURL(uploaded.url);
      if (previousUrl && previousUrl !== uploaded.url) {
        void deleteStorageFileByUrl(previousUrl);
      }
      setSuccess('Logotipo subido correctamente. Guarda los cambios para confirmarlo.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo subir el logotipo.');
    } finally {
      setLogoProgress(null);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;

    setError('');
    setSuccess('');

    if (accountType === 'company' && !companyName.trim()) {
      setError('Ingresa el nombre comercial o razón social de la empresa.');
      return;
    }

    setSaving(true);
    try {
      await saveEmployerProfile(firebaseUser.uid, {
        accountType,
        displayName,
        companyName: accountType === 'company' ? companyName : undefined,
        industry,
        logoURL: logoURL || undefined,
        description,
        province,
        website,
      });
      await refreshAccount();
      setSuccess('Tu perfil de empleador se actualizó correctamente.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el perfil.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center">
        <div className="flex items-center gap-3 text-sm font-medium text-navy/70">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-electric border-t-transparent" />
          Cargando perfil de empresa...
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
              Perfil de empresa o empleador
            </h1>
            <p className="mt-1 text-sm text-navy/70">
              Genera confianza mostrando información clara a los candidatos en Panamá.
            </p>
          </div>

          {verified && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3.5 py-1.5 text-xs font-bold text-emerald-800 border border-emerald-200">
              <BadgeCheck className="h-4 w-4" />
              Empleador verificado
            </span>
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

        <form onSubmit={handleSubmit} className="space-y-6">
          <section className="rounded-3xl border border-navy/10 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="font-display text-lg font-bold text-navy">Logotipo y tipo de cuenta</h2>

            <div className="mt-5 flex flex-col gap-6 sm:flex-row sm:items-center">
              <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-navy/10 bg-navy-50">
                {logoURL ? (
                  <img
                    src={logoURL}
                    alt={companyName || displayName || 'Logo de empresa'}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Building2 className="h-9 w-9 text-navy/35" />
                )}
              </div>

              <div className="space-y-2.5">
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    disabled={logoProgress !== null}
                    className="btn-outline px-4 py-2.5"
                  >
                    <Camera className="h-4 w-4" />
                    {logoProgress !== null ? `Subiendo ${logoProgress}%...` : 'Subir logotipo'}
                  </button>
                  {logoURL && (
                    <button
                      type="button"
                      onClick={() => setLogoURL('')}
                      className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-medium text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                      Quitar
                    </button>
                  )}
                </div>
                <p className="text-xs text-navy/55">
                  JPG, PNG o WebP hasta 2 MB (Firebase Storage).
                </p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 sm:max-w-md">
              <button
                type="button"
                onClick={() => setAccountType('company')}
                className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                  accountType === 'company'
                    ? 'border-navy bg-navy text-white'
                    : 'border-navy/15 text-navy/75'
                }`}
              >
                Empresa
              </button>
              <button
                type="button"
                onClick={() => setAccountType('personal')}
                className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                  accountType === 'personal'
                    ? 'border-navy bg-navy text-white'
                    : 'border-navy/15 text-navy/75'
                }`}
              >
                Empleador personal
              </button>
            </div>
          </section>

          <section className="space-y-4 rounded-3xl border border-navy/10 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="font-display text-lg font-bold text-navy">Datos principales</h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="ep-display" className="mb-1.5 block text-sm font-medium text-navy">
                  Persona responsable <span className="text-electric">*</span>
                </label>
                <input
                  id="ep-display"
                  type="text"
                  required
                  maxLength={120}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="input-field"
                />
              </div>

              {accountType === 'company' && (
                <div>
                  <label htmlFor="ep-company" className="mb-1.5 block text-sm font-medium text-navy">
                    Nombre de la empresa <span className="text-electric">*</span>
                  </label>
                  <input
                    id="ep-company"
                    type="text"
                    required
                    maxLength={120}
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Razón social o nombre comercial"
                    className="input-field"
                  />
                </div>
              )}

              <div>
                <label htmlFor="ep-industry" className="mb-1.5 block text-sm font-medium text-navy">
                  Sector o rubro
                </label>
                <input
                  id="ep-industry"
                  type="text"
                  maxLength={80}
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  placeholder="Ej. Construcción, Comercio, Logística, Salud..."
                  className="input-field"
                />
              </div>

              <div>
                <label htmlFor="ep-province" className="mb-1.5 block text-sm font-medium text-navy">
                  Provincia principal <span className="text-electric">*</span>
                </label>
                <select
                  id="ep-province"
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
            </div>

            <div>
              <label htmlFor="ep-website" className="mb-1.5 block text-sm font-medium text-navy">
                Sitio web o red profesional (opcional)
              </label>
              <input
                id="ep-website"
                type="text"
                maxLength={150}
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://tuempresa.com"
                className="input-field"
              />
            </div>

            <div>
              <label htmlFor="ep-description" className="mb-1.5 block text-sm font-medium text-navy">
                Descripción
              </label>
              <textarea
                id="ep-description"
                rows={4}
                maxLength={1200}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Cuenta brevemente a qué se dedica tu empresa o qué tipo de apoyo necesitas..."
                className="input-field resize-y"
              />
            </div>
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
