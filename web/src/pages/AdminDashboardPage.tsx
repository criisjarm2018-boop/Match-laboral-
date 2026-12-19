import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  BadgeCheck,
  BarChart3,
  Briefcase,
  Building2,
  CheckCircle2,
  ExternalLink,
  Flag,
  HeartHandshake,
  Layers,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import {
  formatOccupationLabel,
  getCategoryById,
  getOccupationsByCategory,
  OCCUPATION_CATEGORIES,
} from '../data/occupations';
import {
  adminAddCustomCategory,
  adminDeleteCustomCategory,
  adminDeleteJob,
  adminDeleteMatch,
  adminSetEmployerVerified,
  adminUpdateJobStatus,
  adminUpdateMatchStatus,
  adminUpdateReportStatus,
  adminUpdateUserRole,
  fetchAdminSnapshot,
  type AdminSnapshotData,
} from '../lib/admin';
import { formatSalaryRange, JOB_STATUS_LABELS } from '../lib/jobs';
import type { JobStatus, MatchRecord, ReportRecord, UserRole } from '../types/models';

type AdminTab =
  | 'estadisticas'
  | 'usuarios'
  | 'empresas'
  | 'vacantes'
  | 'categorias'
  | 'coincidencias'
  | 'reportes';

const TABS: readonly { id: AdminTab; label: string; icon: typeof Users }[] = [
  { id: 'estadisticas', label: 'Estadísticas', icon: BarChart3 },
  { id: 'usuarios', label: 'Usuarios', icon: Users },
  { id: 'empresas', label: 'Empresas', icon: Building2 },
  { id: 'vacantes', label: 'Vacantes', icon: Briefcase },
  { id: 'categorias', label: 'Categorías', icon: Layers },
  { id: 'coincidencias', label: 'Coincidencias', icon: HeartHandshake },
  { id: 'reportes', label: 'Reportes', icon: Flag },
] as const;

const ROLE_LABELS: Record<UserRole, string> = {
  worker: 'Trabajador',
  employer: 'Empleador',
  admin: 'Admin',
};

export function AdminDashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as AdminTab | null) ?? 'estadisticas';
  const [activeTab, setActiveTab] = useState<AdminTab>(
    TABS.some((t) => t.id === initialTab) ? initialTab : 'estadisticas',
  );

  const [data, setData] = useState<AdminSnapshotData>({
    users: [],
    employers: [],
    jobs: [],
    matches: [],
    reports: [],
    customCategories: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const snapshot = await fetchAdminSnapshot();
      setData(snapshot);
    } catch {
      setError(
        'No se pudieron cargar los datos administrativos. Verifica que tu cuenta tenga rol "admin" y que firestore.rules esté desplegado.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleTabChange = (tab: AdminTab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
    setSearchTerm('');
    setSuccess('');
  };

  const stats = useMemo(() => {
    const workers = data.users.filter((u) => u.role === 'worker').length;
    const employers = data.users.filter((u) => u.role === 'employer').length;
    const verifiedEmployers = data.employers.filter((e) => e.verified).length;
    const activeJobs = data.jobs.filter((j) => j.status === 'active').length;
    const openReports = data.reports.filter((r) => r.status === 'open').length;

    const jobsByProvince = new Map<string, number>();
    const jobsByCategory = new Map<string, number>();
    data.jobs.forEach((job) => {
      jobsByProvince.set(job.province, (jobsByProvince.get(job.province) ?? 0) + 1);
      const catName = getCategoryById(job.categoryId)?.shortName ?? 'Otra';
      jobsByCategory.set(catName, (jobsByCategory.get(catName) ?? 0) + 1);
    });

    const topProvinces = Array.from(jobsByProvince.entries()).sort((a, b) => b[1] - a[1]);
    const topCategories = Array.from(jobsByCategory.entries()).sort((a, b) => b[1] - a[1]);

    return {
      workers,
      employers,
      verifiedEmployers,
      activeJobs,
      openReports,
      topProvinces,
      topCategories,
    };
  }, [data]);

  const q = searchTerm.trim().toLowerCase();

  const filteredUsers = useMemo(
    () =>
      data.users.filter(
        (u) =>
          !q ||
          u.fullName.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.province.toLowerCase().includes(q),
      ),
    [data.users, q],
  );

  const filteredEmployers = useMemo(
    () =>
      data.employers.filter(
        (e) =>
          !q ||
          (e.companyName ?? '').toLowerCase().includes(q) ||
          e.displayName.toLowerCase().includes(q) ||
          e.province.toLowerCase().includes(q),
      ),
    [data.employers, q],
  );

  const filteredJobs = useMemo(
    () =>
      data.jobs.filter(
        (j) =>
          !q ||
          j.title.toLowerCase().includes(q) ||
          j.companyName.toLowerCase().includes(q) ||
          j.province.toLowerCase().includes(q),
      ),
    [data.jobs, q],
  );

  const handleRoleChange = async (uid: string, nextRole: UserRole) => {
    setError('');
    try {
      await adminUpdateUserRole(uid, nextRole);
      setData((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.uid === uid ? { ...u, role: nextRole } : u)),
      }));
      setSuccess(`Rol actualizado a ${ROLE_LABELS[nextRole]}.`);
    } catch {
      setError('No se pudo actualizar el rol del usuario.');
    }
  };

  const handleToggleVerified = async (uid: string, nextVerified: boolean) => {
    setError('');
    try {
      await adminSetEmployerVerified(uid, nextVerified);
      setData((prev) => ({
        ...prev,
        employers: prev.employers.map((e) =>
          e.uid === uid ? { ...e, verified: nextVerified } : e,
        ),
      }));
      setSuccess(nextVerified ? 'Empresa verificada.' : 'Verificación removida.');
    } catch {
      setError('No se pudo actualizar la verificación.');
    }
  };

  const handleJobStatus = async (jobId: string, status: JobStatus) => {
    setError('');
    try {
      await adminUpdateJobStatus(jobId, status);
      setData((prev) => ({
        ...prev,
        jobs: prev.jobs.map((j) => (j.id === jobId ? { ...j, status } : j)),
      }));
      setSuccess(`Vacante actualizada a ${JOB_STATUS_LABELS[status]}.`);
    } catch {
      setError('No se pudo actualizar el estado de la vacante.');
    }
  };

  const handleDeleteJob = async (jobId: string, title: string) => {
    if (!window.confirm(`¿Eliminar definitivamente la vacante "${title}"?`)) return;
    setError('');
    try {
      await adminDeleteJob(jobId);
      setData((prev) => ({
        ...prev,
        jobs: prev.jobs.filter((j) => j.id !== jobId),
      }));
      setSuccess('Vacante eliminada.');
    } catch {
      setError('No se pudo eliminar la vacante.');
    }
  };

  const handleAddCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setError('');
    try {
      const id = await adminAddCustomCategory(newCatName, newCatDesc);
      setData((prev) => ({
        ...prev,
        customCategories: [
          ...prev.customCategories,
          { id, name: newCatName.trim(), description: newCatDesc.trim(), active: true },
        ],
      }));
      setNewCatName('');
      setNewCatDesc('');
      setSuccess('Categoría adicional guardada en Firestore.');
    } catch {
      setError('No se pudo crear la categoría.');
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!window.confirm('¿Eliminar esta categoría adicional?')) return;
    setError('');
    try {
      await adminDeleteCustomCategory(id);
      setData((prev) => ({
        ...prev,
        customCategories: prev.customCategories.filter((c) => c.id !== id),
      }));
      setSuccess('Categoría eliminada.');
    } catch {
      setError('No se pudo eliminar la categoría.');
    }
  };

  const handleMatchStatus = async (matchId: string, status: MatchRecord['status']) => {
    setError('');
    try {
      await adminUpdateMatchStatus(matchId, status);
      setData((prev) => ({
        ...prev,
        matches: prev.matches.map((m) => (m.id === matchId ? { ...m, status } : m)),
      }));
      setSuccess('Estado de la coincidencia actualizado.');
    } catch {
      setError('No se pudo actualizar la coincidencia.');
    }
  };

  const handleDeleteMatch = async (matchId: string) => {
    if (!window.confirm('¿Eliminar este registro de coincidencia?')) return;
    setError('');
    try {
      await adminDeleteMatch(matchId);
      setData((prev) => ({
        ...prev,
        matches: prev.matches.filter((m) => m.id !== matchId),
      }));
      setSuccess('Coincidencia eliminada.');
    } catch {
      setError('No se pudo eliminar la coincidencia.');
    }
  };

  const handleReportStatus = async (reportId: string, status: ReportRecord['status']) => {
    setError('');
    try {
      await adminUpdateReportStatus(reportId, status);
      setData((prev) => ({
        ...prev,
        reports: prev.reports.map((r) => (r.id === reportId ? { ...r, status } : r)),
      }));
      setSuccess('Estado del reporte actualizado.');
    } catch {
      setError('No se pudo actualizar el reporte.');
    }
  };

  return (
    <div className="bg-navy-50/50 py-10 md:py-12">
      <div className="container-page space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-electric">
              Administración
            </p>
            <h1 className="mt-1 font-display text-3xl font-extrabold text-navy">
              Panel administrativo
            </h1>
            <p className="mt-1 text-sm text-navy/70">
              Gestión en tiempo real de usuarios, empresas, vacantes, categorías, coincidencias,
              reportes y estadísticas de Match Laboral.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            className="btn-outline px-4 py-2.5"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </button>
        </div>

        {/* Navegación por pestañas */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabChange(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                  active
                    ? 'bg-navy text-white shadow-sm'
                    : 'border border-navy/10 bg-white text-navy/75 hover:border-electric hover:text-electric'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
                {tab.id === 'reportes' && stats.openReports > 0 && (
                  <span className="rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {stats.openReports}
                  </span>
                )}
              </button>
            );
          })}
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

        {['usuarios', 'empresas', 'vacantes'].includes(activeTab) && (
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy/45" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar en esta sección..."
              className="input-field pl-10"
            />
          </div>
        )}

        {loading ? (
          <div className="flex min-h-[35vh] items-center justify-center rounded-3xl border border-navy/10 bg-white">
            <div className="flex items-center gap-3 text-sm font-medium text-navy/70">
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-electric border-t-transparent" />
              Consultando Firestore...
            </div>
          </div>
        ) : (
          <>
            {/* ESTADÍSTICAS */}
            {activeTab === 'estadisticas' && (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                  {[
                    { label: 'Trabajadores', value: stats.workers, accent: 'text-electric' },
                    { label: 'Empleadores', value: stats.employers, accent: 'text-navy' },
                    {
                      label: 'Empresas verificadas',
                      value: stats.verifiedEmployers,
                      accent: 'text-emerald-700',
                    },
                    { label: 'Vacantes activas', value: stats.activeJobs, accent: 'text-electric' },
                    { label: 'Matches totales', value: data.matches.length, accent: 'text-navy' },
                  ].map((kpi) => (
                    <div
                      key={kpi.label}
                      className="rounded-2xl border border-navy/10 bg-white p-5 shadow-sm"
                    >
                      <p className="text-xs font-semibold uppercase tracking-wide text-navy/55">
                        {kpi.label}
                      </p>
                      <p className={`mt-2 font-display text-3xl font-extrabold ${kpi.accent}`}>
                        {kpi.value}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="grid gap-6 lg:grid-cols-2">
                  <div className="rounded-3xl border border-navy/10 bg-white p-6 shadow-sm">
                    <h2 className="font-display text-lg font-bold text-navy">
                      Vacantes por provincia
                    </h2>
                    {stats.topProvinces.length === 0 ? (
                      <p className="mt-4 text-sm text-navy/55">Sin vacantes registradas aún.</p>
                    ) : (
                      <ul className="mt-4 space-y-3">
                        {stats.topProvinces.map(([prov, count]) => (
                          <li key={prov} className="space-y-1">
                            <div className="flex justify-between text-xs font-semibold text-navy">
                              <span>{prov}</span>
                              <span>{count}</span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-full bg-navy-50">
                              <div
                                className="h-full rounded-full bg-electric"
                                style={{
                                  width: `${Math.max(
                                    8,
                                    Math.round((count / Math.max(1, data.jobs.length)) * 100),
                                  )}%`,
                                }}
                              />
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="rounded-3xl border border-navy/10 bg-white p-6 shadow-sm">
                    <h2 className="font-display text-lg font-bold text-navy">
                      Vacantes por categoría
                    </h2>
                    {stats.topCategories.length === 0 ? (
                      <p className="mt-4 text-sm text-navy/55">Sin vacantes registradas aún.</p>
                    ) : (
                      <ul className="mt-4 space-y-3">
                        {stats.topCategories.map(([cat, count]) => (
                          <li key={cat} className="space-y-1">
                            <div className="flex justify-between text-xs font-semibold text-navy">
                              <span>{cat}</span>
                              <span>{count}</span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-full bg-navy-50">
                              <div
                                className="h-full rounded-full bg-navy"
                                style={{
                                  width: `${Math.max(
                                    8,
                                    Math.round((count / Math.max(1, data.jobs.length)) * 100),
                                  )}%`,
                                }}
                              />
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* USUARIOS */}
            {activeTab === 'usuarios' && (
              <div className="overflow-x-auto rounded-3xl border border-navy/10 bg-white shadow-sm">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-navy/10 bg-navy-50/70 text-xs font-bold uppercase tracking-wider text-navy/65">
                    <tr>
                      <th className="px-5 py-3.5">Nombre</th>
                      <th className="px-5 py-3.5">Correo</th>
                      <th className="px-5 py-3.5">Provincia</th>
                      <th className="px-5 py-3.5">Ocupación / Empresa</th>
                      <th className="px-5 py-3.5">Rol</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-navy/5">
                    {filteredUsers.map((u) => (
                      <tr key={u.uid} className="hover:bg-navy-50/40">
                        <td className="px-5 py-3.5 font-semibold text-navy">{u.fullName}</td>
                        <td className="px-5 py-3.5 text-navy/75">{u.email}</td>
                        <td className="px-5 py-3.5 text-navy/75">{u.province}</td>
                        <td className="px-5 py-3.5 text-navy/75">
                          {u.role === 'worker' && u.occupationId
                            ? formatOccupationLabel(u.occupationId, u.customOccupation)
                            : u.companyName || '—'}
                        </td>
                        <td className="px-5 py-3.5">
                          <select
                            value={u.role}
                            onChange={(e) => void handleRoleChange(u.uid, e.target.value as UserRole)}
                            aria-label={`Rol de ${u.fullName}`}
                            className="rounded-lg border border-navy/15 bg-white px-2.5 py-1.5 text-xs font-semibold text-navy"
                          >
                            <option value="worker">Trabajador</option>
                            <option value="employer">Empleador</option>
                            <option value="admin">Administrador</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredUsers.length === 0 && (
                  <p className="p-8 text-center text-sm text-navy/55">
                    No se encontraron usuarios.
                  </p>
                )}
              </div>
            )}

            {/* EMPRESAS */}
            {activeTab === 'empresas' && (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {filteredEmployers.map((emp) => (
                  <article
                    key={emp.uid}
                    className="flex flex-col rounded-2xl border border-navy/10 bg-white p-6 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-display text-lg font-bold text-navy">
                          {emp.companyName || emp.displayName}
                        </h3>
                        <p className="text-xs text-navy/60">
                          {emp.accountType === 'company' ? 'Empresa' : 'Personal'} · {emp.province}
                        </p>
                      </div>
                      {emp.verified && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                          <BadgeCheck className="h-3.5 w-3.5" />
                          Verificada
                        </span>
                      )}
                    </div>
                    {emp.description && (
                      <p className="mt-3 line-clamp-2 text-sm text-navy/70">{emp.description}</p>
                    )}
                    <div className="mt-auto pt-4">
                      <button
                        type="button"
                        onClick={() => void handleToggleVerified(emp.uid, !emp.verified)}
                        className={emp.verified ? 'btn-outline w-full py-2 text-xs' : 'btn-primary w-full py-2 text-xs'}
                      >
                        {emp.verified ? 'Quitar verificación' : 'Verificar empresa'}
                      </button>
                    </div>
                  </article>
                ))}
                {filteredEmployers.length === 0 && (
                  <div className="col-span-full rounded-2xl border border-dashed border-navy/20 bg-white p-10 text-center text-sm text-navy/55">
                    No hay perfiles de empresa registrados aún.
                  </div>
                )}
              </div>
            )}

            {/* VACANTES */}
            {activeTab === 'vacantes' && (
              <div className="overflow-x-auto rounded-3xl border border-navy/10 bg-white shadow-sm">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-navy/10 bg-navy-50/70 text-xs font-bold uppercase tracking-wider text-navy/65">
                    <tr>
                      <th className="px-5 py-3.5">Vacante</th>
                      <th className="px-5 py-3.5">Empresa</th>
                      <th className="px-5 py-3.5">Provincia / Salario</th>
                      <th className="px-5 py-3.5">Estado</th>
                      <th className="px-5 py-3.5 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-navy/5">
                    {filteredJobs.map((job) => (
                      <tr key={job.id} className="hover:bg-navy-50/40">
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-navy">{job.title}</p>
                          <p className="text-xs text-navy/55">
                            {formatOccupationLabel(job.occupationId, job.customOccupation)}
                          </p>
                        </td>
                        <td className="px-5 py-3.5 text-navy/80">{job.companyName}</td>
                        <td className="px-5 py-3.5 text-xs text-navy/75">
                          {job.province} · {formatSalaryRange(job.salaryMin, job.salaryMax)}
                        </td>
                        <td className="px-5 py-3.5">
                          <select
                            value={job.status}
                            onChange={(e) =>
                              void handleJobStatus(job.id, e.target.value as JobStatus)
                            }
                            className="rounded-lg border border-navy/15 bg-white px-2.5 py-1.5 text-xs font-semibold text-navy"
                          >
                            {Object.entries(JOB_STATUS_LABELS).map(([k, label]) => (
                              <option key={k} value={k}>
                                {label}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex items-center gap-2">
                            <Link
                              to={`/vacantes/${job.id}`}
                              className="rounded-lg p-1.5 text-navy/60 hover:bg-navy-50 hover:text-electric"
                              aria-label="Ver vacante"
                            >
                              <ExternalLink className="h-4 w-4" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => void handleDeleteJob(job.id, job.title)}
                              className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                              aria-label="Eliminar vacante"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredJobs.length === 0 && (
                  <p className="p-8 text-center text-sm text-navy/55">
                    No se encontraron vacantes.
                  </p>
                )}
              </div>
            )}

            {/* CATEGORÍAS */}
            {activeTab === 'categorias' && (
              <div className="space-y-6">
                <form
                  onSubmit={handleAddCategory}
                  className="grid gap-3 rounded-2xl border border-navy/10 bg-white p-5 shadow-sm md:grid-cols-12"
                >
                  <input
                    type="text"
                    required
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    placeholder="Nueva categoría adicional..."
                    className="input-field md:col-span-4"
                  />
                  <input
                    type="text"
                    value={newCatDesc}
                    onChange={(e) => setNewCatDesc(e.target.value)}
                    placeholder="Descripción breve"
                    className="input-field md:col-span-6"
                  />
                  <button type="submit" className="btn-primary md:col-span-2">
                    <Plus className="h-4 w-4" />
                    Agregar
                  </button>
                </form>

                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {OCCUPATION_CATEGORIES.map((cat) => (
                    <div
                      key={cat.id}
                      className="rounded-2xl border border-navy/10 bg-white p-5"
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="font-display text-base font-bold text-navy">{cat.name}</h3>
                        <span className="rounded-full bg-electric-50 px-2.5 py-0.5 text-xs font-semibold text-electric">
                          Base ({getOccupationsByCategory(cat.id).length})
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-navy/65">{cat.description}</p>
                    </div>
                  ))}

                  {data.customCategories.map((cat) => (
                    <div
                      key={cat.id}
                      className="rounded-2xl border border-electric/30 bg-electric-50/40 p-5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display text-base font-bold text-navy">{cat.name}</h3>
                        <button
                          type="button"
                          onClick={() => void handleDeleteCategory(cat.id)}
                          className="rounded-lg p-1 text-red-600 hover:bg-red-50"
                          aria-label={`Eliminar ${cat.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      {cat.description && (
                        <p className="mt-1.5 text-xs text-navy/70">{cat.description}</p>
                      )}
                      <span className="mt-3 inline-block rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-navy/70">
                        Adicional (Firestore)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* COINCIDENCIAS */}
            {activeTab === 'coincidencias' && (
              <div className="overflow-x-auto rounded-3xl border border-navy/10 bg-white shadow-sm">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-navy/10 bg-navy-50/70 text-xs font-bold uppercase tracking-wider text-navy/65">
                    <tr>
                      <th className="px-5 py-3.5">Vacante</th>
                      <th className="px-5 py-3.5">Compatibilidad</th>
                      <th className="px-5 py-3.5">Estado</th>
                      <th className="px-5 py-3.5 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-navy/5">
                    {data.matches.map((m) => (
                      <tr key={m.id} className="hover:bg-navy-50/40">
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-navy">{m.jobTitle}</p>
                          <p className="text-xs text-navy/55">{m.criteriaSummary}</p>
                        </td>
                        <td className="px-5 py-3.5 font-display font-bold text-electric">
                          {m.score}%
                        </td>
                        <td className="px-5 py-3.5">
                          <select
                            value={m.status}
                            onChange={(e) =>
                              void handleMatchStatus(
                                m.id,
                                e.target.value as MatchRecord['status'],
                              )
                            }
                            className="rounded-lg border border-navy/15 bg-white px-2.5 py-1.5 text-xs font-semibold text-navy"
                          >
                            <option value="matched">Activo</option>
                            <option value="archived">Archivado</option>
                            <option value="blocked">Bloqueado</option>
                          </select>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => void handleDeleteMatch(m.id)}
                            className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                            aria-label="Eliminar coincidencia"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {data.matches.length === 0 && (
                  <p className="p-8 text-center text-sm text-navy/55">
                    Aún no se han generado coincidencias.
                  </p>
                )}
              </div>
            )}

            {/* REPORTES */}
            {activeTab === 'reportes' && (
              <div className="space-y-3">
                {data.reports.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-navy/20 bg-white p-10 text-center text-sm text-navy/55">
                    No hay reportes pendientes en la plataforma.
                  </div>
                ) : (
                  data.reports.map((report) => (
                    <div
                      key={report.id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-navy/10 bg-white p-5 shadow-sm"
                    >
                      <div>
                        <span className="rounded-full bg-navy-50 px-2.5 py-0.5 text-[11px] font-bold uppercase text-navy/70">
                          {report.targetType} · ID {report.targetId}
                        </span>
                        <p className="mt-2 text-sm font-medium text-navy">{report.reason}</p>
                      </div>
                      <select
                        value={report.status}
                        onChange={(e) =>
                          void handleReportStatus(
                            report.id,
                            e.target.value as ReportRecord['status'],
                          )
                        }
                        className="rounded-lg border border-navy/15 bg-white px-3 py-2 text-xs font-semibold text-navy"
                      >
                        <option value="open">Abierto</option>
                        <option value="reviewed">En revisión</option>
                        <option value="resolved">Resuelto</option>
                      </select>
                    </div>
                  ))
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
