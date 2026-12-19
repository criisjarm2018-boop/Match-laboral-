import type { JobPosting, MatchCriterion, MatchScoreBreakdown, WorkerProfile } from '../types/models';

function normalizeToken(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/**
 * Calcula un porcentaje transparente de compatibilidad entre un trabajador
 * y una vacante usando criterios objetivos y explicables.
 */
export function calculateMatchCompatibility(
  worker: WorkerProfile,
  job: JobPosting,
): MatchScoreBreakdown {
  const criteria: MatchCriterion[] = [];

  // 1. Coincidencia de ocupación / categoría (35%)
  let occupationScore = 0;
  let occupationDetail = 'Categoría laboral distinta.';
  if (worker.occupationId === job.occupationId && worker.occupationId !== 'otra_profesion') {
    occupationScore = 35;
    occupationDetail = 'Coincidencia exacta de ocupación.';
  } else if (
    worker.occupationId === 'otra_profesion' &&
    job.occupationId === 'otra_profesion' &&
    worker.customOccupation &&
    job.customOccupation &&
    normalizeToken(worker.customOccupation) === normalizeToken(job.customOccupation)
  ) {
    occupationScore = 35;
    occupationDetail = 'Coincidencia exacta en profesión personalizada.';
  } else if (worker.categoryId === job.categoryId) {
    occupationScore = 20;
    occupationDetail = 'Misma categoría profesional en el catálogo.';
  }
  criteria.push({
    label: 'Profesión u oficio',
    matched: occupationScore >= 20,
    weight: 35,
    detail: occupationDetail,
  });

  // 2. Ubicación / provincia (20%)
  const sameProvince =
    normalizeToken(worker.province) === normalizeToken(job.province) ||
    normalizeToken(job.province).includes('remoto');
  const locationScore = sameProvince ? 20 : 0;
  criteria.push({
    label: 'Ubicación en Panamá',
    matched: sameProvince,
    weight: 20,
    detail: sameProvince
      ? normalizeToken(job.province).includes('remoto')
        ? 'La vacante acepta modalidad remota.'
        : `Ambos se encuentran en ${job.province}.`
      : `Vacante en ${job.province}, perfil en ${worker.province}.`,
  });

  // 3. Expectativa salarial (20%)
  const jobCeiling = job.salaryMax && job.salaryMax >= job.salaryMin ? job.salaryMax : job.salaryMin;
  const salaryMatched = jobCeiling >= worker.expectedSalaryMin;
  const salaryScore = salaryMatched ? 20 : worker.expectedSalaryMin <= jobCeiling * 1.15 ? 10 : 0;
  criteria.push({
    label: 'Rango salarial',
    matched: salaryScore >= 10,
    weight: 20,
    detail: salaryMatched
      ? 'El salario ofrecido cubre tu expectativa mínima.'
      : salaryScore === 10
        ? 'Rango salarial cercano (diferencia menor al 15%).'
        : 'La expectativa salarial supera el presupuesto de la vacante.',
  });

  // 4. Disponibilidad (10%)
  const availabilityMatched = worker.availability === job.availability;
  const availabilityScore = availabilityMatched ? 10 : 4;
  criteria.push({
    label: 'Disponibilidad y horario',
    matched: availabilityMatched,
    weight: 10,
    detail: availabilityMatched
      ? `Coincide con jornada ${job.availability.toLowerCase()}.`
      : `Vacante: ${job.availability}. Perfil: ${worker.availability}.`,
  });

  // 5. Habilidades, licencias y certificaciones vs requisitos (15%)
  const workerTokens = [
    ...worker.skills,
    ...worker.certifications,
    ...worker.licenses,
  ].map(normalizeToken);
  const allRequirements = [...job.requiredCriteria, ...job.desiredCriteria];
  const matchedRequirements = allRequirements.filter((req) => {
    const reqNorm = normalizeToken(req);
    return workerTokens.some((tok) => tok && (reqNorm.includes(tok) || tok.includes(reqNorm)));
  });

  const skillsScore =
    allRequirements.length === 0
      ? 15
      : Math.round((matchedRequirements.length / allRequirements.length) * 15);

  criteria.push({
    label: 'Requisitos y certificaciones',
    matched: skillsScore >= 8,
    weight: 15,
    detail:
      allRequirements.length === 0
        ? 'La vacante no especificó requisitos adicionales.'
        : `${matchedRequirements.length} de ${allRequirements.length} criterios coinciden con tu perfil.`,
  });

  const percentage = Math.min(
    100,
    Math.max(0, occupationScore + locationScore + salaryScore + availabilityScore + skillsScore),
  );

  const summary =
    percentage >= 80
      ? 'Alta compatibilidad en ocupación, ubicación y condiciones.'
      : percentage >= 55
        ? 'Buena compatibilidad parcial; revisa los criterios clave.'
        : 'Compatibilidad moderada o baja según tu perfil actual.';

  return { percentage, criteria, summary };
}
