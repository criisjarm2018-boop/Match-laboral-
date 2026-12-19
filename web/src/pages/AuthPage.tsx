import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, Building2, CheckCircle2, UserCheck } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { OccupationSelector } from '../components/OccupationSelector';
import { useAuth } from '../contexts/AuthContext';
import { OTHER_OCCUPATION_ID, PANAMA_PROVINCES } from '../data/occupations';
import type { EmployerAccountType, UserRole } from '../types/models';

type AuthMode = 'login' | 'registro' | 'recuperar';

export function AuthPage() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { firebaseUser, isConfigured, signIn, register, signInWithGoogle, resetPassword } =
    useAuth();

  const initialMode: AuthMode =
    searchParams.get('modo') === 'registro'
      ? 'registro'
      : searchParams.get('modo') === 'recuperar'
        ? 'recuperar'
        : 'login';

  const initialRole: Exclude<UserRole, 'admin'> =
    searchParams.get('rol') === 'employer' ? 'employer' : 'worker';

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [role, setRole] = useState<Exclude<UserRole, 'admin'>>(initialRole);
  const [employerType, setEmployerType] = useState<EmployerAccountType>('company');

  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [province, setProvince] = useState<string>('Panamá');
  const [occupationId, setOccupationId] = useState('');
  const [customOccupation, setCustomOccupation] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const redirectTo =
    (location.state as { from?: string } | null)?.from ?? '/panel';

  useEffect(() => {
    if (firebaseUser) {
      navigate(redirectTo, { replace: true });
    }
  }, [firebaseUser, navigate, redirectTo]);

  useEffect(() => {
    const paramMode = searchParams.get('modo');
    if (paramMode === 'registro' || paramMode === 'login' || paramMode === 'recuperar') {
      setMode(paramMode);
    }
    const paramRole = searchParams.get('rol');
    if (paramRole === 'worker' || paramRole === 'employer') {
      setRole(paramRole);
    }
  }, [searchParams]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    if (mode === 'registro') {
      if (role === 'worker' && !occupationId) {
        setError('Selecciona tu profesión u oficio principal.');
        return;
      }
      if (role === 'worker' && occupationId === OTHER_OCCUPATION_ID && !customOccupation.trim()) {
        setError('Escribe tu profesión u oficio personalizado.');
        return;
      }
      if (role === 'employer' && employerType === 'company' && !companyName.trim()) {
        setError('Ingresa el nombre de la empresa.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await signIn(email, password);
        navigate(redirectTo, { replace: true });
      } else if (mode === 'registro') {
        await register({
          email,
          password,
          fullName,
          role,
          province,
          occupationId: role === 'worker' ? occupationId : undefined,
          customOccupation: role === 'worker' ? customOccupation : undefined,
          employerType: role === 'employer' ? employerType : undefined,
          companyName: role === 'employer' && employerType === 'company' ? companyName : undefined,
        });
        navigate('/panel', { replace: true });
      } else {
        await resetPassword(email);
        setSuccessMessage(
          'Te enviamos un enlace a tu correo electrónico para restablecer la contraseña.',
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo completar la solicitud.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setSuccessMessage('');
    setSubmitting(true);
    try {
      await signInWithGoogle(role, province);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo iniciar sesión con Google.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-navy-50/70 py-12 md:py-16">
      <div className="container-page">
        <div className="mx-auto max-w-xl">
          <div className="mb-8 text-center">
            <Link to="/" className="inline-flex justify-center">
              <BrandLogo variant="dark" size="lg" />
            </Link>
            <p className="mt-3 text-sm text-navy/70">
              {mode === 'login'
                ? 'Inicia sesión para gestionar tus coincidencias y mensajes.'
                : mode === 'registro'
                  ? 'Crea tu cuenta gratuita en Match Laboral Panamá.'
                  : 'Recupera el acceso a tu cuenta.'}
            </p>
          </div>

          {!isConfigured && (
            <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div>
                <p className="font-semibold">Configuración de Firebase pendiente</p>
                <p className="mt-1 text-amber-900/90">
                  Completa las variables <code className="rounded bg-amber-100 px-1">VITE_FIREBASE_*</code>{' '}
                  en el archivo <code className="rounded bg-amber-100 px-1">.env</code> para
                  habilitar el registro e inicio de sesión real. Consulta <code className="rounded bg-amber-100 px-1">README.md</code>.
                </p>
              </div>
            </div>
          )}

          <div className="rounded-3xl border border-navy/10 bg-white p-6 shadow-card sm:p-8">
            {mode !== 'recuperar' && (
              <div className="mb-6 grid grid-cols-2 rounded-xl bg-navy-50 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                    setSuccessMessage('');
                  }}
                  className={`rounded-lg py-2.5 text-sm font-semibold transition ${
                    mode === 'login'
                      ? 'bg-white text-navy shadow-sm'
                      : 'text-navy/60 hover:text-navy'
                  }`}
                >
                  Iniciar sesión
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('registro');
                    setError('');
                    setSuccessMessage('');
                  }}
                  className={`rounded-lg py-2.5 text-sm font-semibold transition ${
                    mode === 'registro'
                      ? 'bg-white text-navy shadow-sm'
                      : 'text-navy/60 hover:text-navy'
                  }`}
                >
                  Crear cuenta
                </button>
              </div>
            )}

            {error && (
              <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {successMessage && (
              <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-900">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{successMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'registro' && (
                <>
                  <div>
                    <p className="mb-2 text-sm font-medium text-navy">
                      ¿Cómo deseas usar Match Laboral?
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setRole('worker')}
                        className={`flex flex-col items-center gap-2 rounded-2xl border p-4 text-center transition ${
                          role === 'worker'
                            ? 'border-electric bg-electric-50 text-electric'
                            : 'border-navy/15 bg-white text-navy/75 hover:border-navy/30'
                        }`}
                      >
                        <UserCheck className="h-5 w-5" />
                        <span className="text-xs font-bold uppercase tracking-wide">
                          Busco empleo
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setRole('employer')}
                        className={`flex flex-col items-center gap-2 rounded-2xl border p-4 text-center transition ${
                          role === 'employer'
                            ? 'border-electric bg-electric-50 text-electric'
                            : 'border-navy/15 bg-white text-navy/75 hover:border-navy/30'
                        }`}
                      >
                        <Building2 className="h-5 w-5" />
                        <span className="text-xs font-bold uppercase tracking-wide">
                          Necesito contratar
                        </span>
                      </button>
                    </div>
                  </div>

                  {role === 'employer' && (
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setEmployerType('company')}
                        className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                          employerType === 'company'
                            ? 'border-navy bg-navy text-white'
                            : 'border-navy/15 text-navy/75'
                        }`}
                      >
                        Soy empresa
                      </button>
                      <button
                        type="button"
                        onClick={() => setEmployerType('personal')}
                        className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                          employerType === 'personal'
                            ? 'border-navy bg-navy text-white'
                            : 'border-navy/15 text-navy/75'
                        }`}
                      >
                        Empleador personal
                      </button>
                    </div>
                  )}

                  <div>
                    <label htmlFor="auth-fullname" className="mb-1.5 block text-sm font-medium text-navy">
                      Nombre completo <span className="text-electric">*</span>
                    </label>
                    <input
                      id="auth-fullname"
                      type="text"
                      required
                      minLength={2}
                      maxLength={120}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Nombre y apellido"
                      className="input-field"
                    />
                  </div>

                  {role === 'employer' && employerType === 'company' && (
                    <div>
                      <label htmlFor="auth-company" className="mb-1.5 block text-sm font-medium text-navy">
                        Nombre de la empresa <span className="text-electric">*</span>
                      </label>
                      <input
                        id="auth-company"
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
                    <label htmlFor="auth-province" className="mb-1.5 block text-sm font-medium text-navy">
                      Provincia en Panamá <span className="text-electric">*</span>
                    </label>
                    <select
                      id="auth-province"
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

                  {role === 'worker' && (
                    <OccupationSelector
                      idPrefix="auth-occupation"
                      occupationId={occupationId}
                      customOccupation={customOccupation}
                      onOccupationChange={setOccupationId}
                      onCustomOccupationChange={setCustomOccupation}
                      required
                    />
                  )}
                </>
              )}

              <div>
                <label htmlFor="auth-email" className="mb-1.5 block text-sm font-medium text-navy">
                  Correo electrónico <span className="text-electric">*</span>
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tucorreo@ejemplo.com"
                  autoComplete="email"
                  className="input-field"
                />
              </div>

              {mode !== 'recuperar' && (
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label htmlFor="auth-password" className="text-sm font-medium text-navy">
                      Contraseña <span className="text-electric">*</span>
                    </label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => {
                          setMode('recuperar');
                          setError('');
                          setSuccessMessage('');
                        }}
                        className="text-xs font-semibold text-electric hover:underline"
                      >
                        ¿Olvidaste tu contraseña?
                      </button>
                    )}
                  </div>
                  <input
                    id="auth-password"
                    type="password"
                    required
                    minLength={mode === 'registro' ? 6 : 1}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'registro' ? 'Mínimo 6 caracteres' : 'Tu contraseña'}
                    autoComplete={mode === 'registro' ? 'new-password' : 'current-password'}
                    className="input-field"
                  />
                </div>
              )}

              <button type="submit" disabled={submitting} className="btn-primary w-full py-3.5">
                {submitting
                  ? 'Procesando...'
                  : mode === 'login'
                    ? 'Iniciar sesión'
                    : mode === 'registro'
                      ? 'Crear cuenta gratis'
                      : 'Enviar enlace de recuperación'}
              </button>
            </form>

            {mode !== 'recuperar' && (
              <>
                <div className="my-5 flex items-center gap-3 text-xs text-navy/45">
                  <span className="h-px flex-1 bg-navy/10" />
                  <span>o continúa con</span>
                  <span className="h-px flex-1 bg-navy/10" />
                </div>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleGoogleSignIn}
                  className="btn-outline w-full"
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.7-2.4 3.5v2.9h3.9c2.3-2.1 3.5-5.2 3.5-8.6z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-2.9c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1C3.3 21.4 7.3 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.3 14.4c-.2-.7-.4-1.5-.4-2.4s.2-1.7.4-2.4V6.5H1.3C.5 8.1 0 10 0 12s.5 3.9 1.3 5.5l4-3.1z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4C17.9 1.2 15.2 0 12 0 7.3 0 3.3 2.6 1.3 6.5l4 3.1c.9-2.9 3.6-4.8 6.7-4.8z"
                    />
                  </svg>
                  Continuar con Google
                </button>
              </>
            )}

            {mode === 'recuperar' && (
              <div className="mt-5 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                    setSuccessMessage('');
                  }}
                  className="text-sm font-semibold text-electric hover:underline"
                >
                  Volver a iniciar sesión
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
