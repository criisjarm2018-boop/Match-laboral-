/**
 * Catálogo laboral centralizado de Panamá para Match Laboral.
 * Única fuente de verdad compartida entre perfiles de trabajadores,
 * publicación de vacantes, buscador, filtros y panel administrativo.
 */

export type OccupationCategoryId =
  | 'administracion_finanzas'
  | 'ventas_atencion'
  | 'transporte_logistica'
  | 'construccion_tecnicos'
  | 'gastronomia_hoteleria'
  | 'servicios_mantenimiento'
  | 'salud'
  | 'educacion_tecnologia'
  | 'otra';

export interface OccupationCategory {
  id: OccupationCategoryId;
  name: string;
  shortName: string;
  description: string;
}

export interface OccupationItem {
  id: string;
  number?: number;
  label: string;
  categoryId: OccupationCategoryId;
  keywords: string[];
  isCustom?: boolean;
}

export const OTHER_OCCUPATION_ID = 'otra_profesion';

export const OCCUPATION_CATEGORIES: readonly OccupationCategory[] = [
  {
    id: 'administracion_finanzas',
    name: 'Administración y Finanzas',
    shortName: 'Administración',
    description: 'Oficina, contabilidad, secretariado y gestión de talento humano.',
  },
  {
    id: 'ventas_atencion',
    name: 'Ventas y Atención al Cliente',
    shortName: 'Ventas',
    description: 'Comercio minorista, cajas, supervisión, gerencia y call center.',
  },
  {
    id: 'transporte_logistica',
    name: 'Transporte y Logística',
    shortName: 'Logística',
    description: 'Conducción, mensajería, bodegas y operación de montacargas.',
  },
  {
    id: 'construccion_tecnicos',
    name: 'Construcción y Oficios Técnicos',
    shortName: 'Construcción y Técnicos',
    description: 'Obra civil, electricidad, plomería, soldadura y refrigeración.',
  },
  {
    id: 'gastronomia_hoteleria',
    name: 'Gastronomía y Hotelería',
    shortName: 'Gastronomía',
    description: 'Cocina, restaurantes, cafeterías y operación hotelera.',
  },
  {
    id: 'servicios_mantenimiento',
    name: 'Seguridad y Mantenimiento',
    shortName: 'Servicios',
    description: 'Seguridad, limpieza, jardinería, conserjería y apoyo general.',
  },
  {
    id: 'salud',
    name: 'Salud y Farmacia',
    shortName: 'Salud',
    description: 'Enfermería, medicina general y atención farmacéutica.',
  },
  {
    id: 'educacion_tecnologia',
    name: 'Educación y Tecnología',
    shortName: 'Educación y TI',
    description: 'Docencia, soporte técnico e informática empresarial.',
  },
  {
    id: 'otra',
    name: 'Otra profesión u oficio',
    shortName: 'Otra',
    description: 'Registra cualquier ocupación o especialidad fuera del catálogo base.',
  },
] as const;

export const OCCUPATIONS: readonly OccupationItem[] = [
  // 1–5 Administración y Finanzas
  {
    id: 'asistente_administrativo',
    number: 1,
    label: 'Asistente administrativo',
    categoryId: 'administracion_finanzas',
    keywords: ['oficina', 'administración', 'archivo', 'facturación', 'asistente'],
  },
  {
    id: 'secretaria_ejecutiva',
    number: 2,
    label: 'Secretaria / asistente ejecutiva',
    categoryId: 'administracion_finanzas',
    keywords: ['secretaria', 'ejecutiva', 'agenda', 'gerencia', 'recepción'],
  },
  {
    id: 'recepcionista',
    number: 3,
    label: 'Recepcionista',
    categoryId: 'administracion_finanzas',
    keywords: ['recepción', 'front desk', 'visitas', 'teléfono', 'oficina'],
  },
  {
    id: 'contador_auxiliar',
    number: 4,
    label: 'Contador / auxiliar contable',
    categoryId: 'administracion_finanzas',
    keywords: ['contabilidad', 'cpa', 'finanzas', 'planilla', 'impuestos', 'itbms'],
  },
  {
    id: 'recursos_humanos',
    number: 5,
    label: 'Recursos humanos',
    categoryId: 'administracion_finanzas',
    keywords: ['rrhh', 'reclutamiento', 'selección', 'talento', 'nómina'],
  },

  // 6–10 Ventas y Atención al Cliente
  {
    id: 'vendedor_asesor_comercial',
    number: 6,
    label: 'Vendedor / asesor comercial',
    categoryId: 'ventas_atencion',
    keywords: ['ventas', 'comercial', 'asesor', 'clientes', 'ejecutivo'],
  },
  {
    id: 'cajero',
    number: 7,
    label: 'Cajero',
    categoryId: 'ventas_atencion',
    keywords: ['caja', 'cobro', 'pos', 'supermercado', 'tienda'],
  },
  {
    id: 'supervisor_ventas',
    number: 8,
    label: 'Supervisor de ventas',
    categoryId: 'ventas_atencion',
    keywords: ['supervisor', 'metas', 'equipo', 'comercial', 'rutas'],
  },
  {
    id: 'gerente_tienda',
    number: 9,
    label: 'Gerente de tienda',
    categoryId: 'ventas_atencion',
    keywords: ['gerente', 'retail', 'encargado', 'local', 'inventario'],
  },
  {
    id: 'atencion_cliente_call_center',
    number: 10,
    label: 'Atención al cliente / call center',
    categoryId: 'ventas_atencion',
    keywords: ['call center', 'servicio', 'soporte', 'bilingüe', 'sac'],
  },

  // 11–15 Transporte y Logística
  {
    id: 'conductor_chofer_privado',
    number: 11,
    label: 'Conductor / chófer privado',
    categoryId: 'transporte_logistica',
    keywords: ['chofer', 'conductor', 'licencia', 'transporte', 'privado'],
  },
  {
    id: 'conductor_camion',
    number: 12,
    label: 'Conductor de camión',
    categoryId: 'transporte_logistica',
    keywords: ['camión', 'mula', 'carga', 'licencia comercial', 'distribución'],
  },
  {
    id: 'mensajero_repartidor',
    number: 13,
    label: 'Mensajero / repartidor',
    categoryId: 'transporte_logistica',
    keywords: ['mensajero', 'delivery', 'moto', 'reparto', 'encomiendas'],
  },
  {
    id: 'bodeguero_almacenista',
    number: 14,
    label: 'Bodeguero / almacenista',
    categoryId: 'transporte_logistica',
    keywords: ['bodega', 'almacén', 'inventario', 'despacho', 'picking'],
  },
  {
    id: 'operador_montacargas',
    number: 15,
    label: 'Operador de montacargas',
    categoryId: 'transporte_logistica',
    keywords: ['montacargas', 'forklift', 'centro logístico', 'carga'],
  },

  // 16–20 Construcción y Oficios Técnicos
  {
    id: 'albanil_construccion',
    number: 16,
    label: 'Albañil / ayudante de construcción',
    categoryId: 'construccion_tecnicos',
    keywords: ['albañil', 'obra', 'construcción', 'repello', 'bloque'],
  },
  {
    id: 'electricista',
    number: 17,
    label: 'Electricista',
    categoryId: 'construccion_tecnicos',
    keywords: ['eléctrico', 'cableado', 'junta técnica', 'tableros', 'instalación'],
  },
  {
    id: 'plomero',
    number: 18,
    label: 'Plomero',
    categoryId: 'construccion_tecnicos',
    keywords: ['plomería', 'tubería', 'fontanero', 'fugas', 'sanitario'],
  },
  {
    id: 'soldador',
    number: 19,
    label: 'Soldador',
    categoryId: 'construccion_tecnicos',
    keywords: ['soldadura', 'mig', 'tig', 'metal', 'estructuras'],
  },
  {
    id: 'tecnico_refrigeracion_ac',
    number: 20,
    label: 'Técnico en refrigeración y aire acondicionado',
    categoryId: 'construccion_tecnicos',
    keywords: ['aire acondicionado', 'hvac', 'refrigeración', 'split', 'mantenimiento'],
  },

  // 21–25 Gastronomía y Hotelería
  {
    id: 'cocinero_chef',
    number: 21,
    label: 'Cocinero / chef',
    categoryId: 'gastronomia_hoteleria',
    keywords: ['cocina', 'chef', 'parrilla', 'carnet de salud', 'gastronomía'],
  },
  {
    id: 'ayudante_cocina',
    number: 22,
    label: 'Ayudante de cocina',
    categoryId: 'gastronomia_hoteleria',
    keywords: ['cocina', 'preparación', 'lavaplatos', 'restaurante'],
  },
  {
    id: 'salonero_mesero',
    number: 23,
    label: 'Salonero / mesero',
    categoryId: 'gastronomia_hoteleria',
    keywords: ['salonero', 'mesero', 'restaurante', 'servicio', 'carnet blanco'],
  },
  {
    id: 'barista',
    number: 24,
    label: 'Barista',
    categoryId: 'gastronomia_hoteleria',
    keywords: ['café', 'cafetería', 'espresso', 'barista', 'atención'],
  },
  {
    id: 'camarero_hotel',
    number: 25,
    label: 'Camarero / personal de hotel',
    categoryId: 'gastronomia_hoteleria',
    keywords: ['hotel', 'hotelería', 'ama de llaves', 'housekeeping', 'camarero'],
  },

  // 26–30 Seguridad y Mantenimiento
  {
    id: 'agente_seguridad',
    number: 26,
    label: 'Agente de seguridad',
    categoryId: 'servicios_mantenimiento',
    keywords: ['seguridad', 'vigilante', 'celador', 'guardia', 'cctv'],
  },
  {
    id: 'personal_limpieza',
    number: 27,
    label: 'Personal de limpieza',
    categoryId: 'servicios_mantenimiento',
    keywords: ['aseo', 'limpieza', 'oficina', 'doméstica', 'higienización'],
  },
  {
    id: 'ayudante_general',
    number: 28,
    label: 'Ayudante general',
    categoryId: 'servicios_mantenimiento',
    keywords: ['ayudante', 'general', 'operario', 'apoyo', 'carga y descarga'],
  },
  {
    id: 'jardinero_areas_verdes',
    number: 29,
    label: 'Jardinero / mantenimiento de áreas verdes',
    categoryId: 'servicios_mantenimiento',
    keywords: ['jardinería', 'poda', 'áreas verdes', 'paisajismo', 'finca'],
  },
  {
    id: 'conserje_edificio',
    number: 30,
    label: 'Conserje / encargado de edificio',
    categoryId: 'servicios_mantenimiento',
    keywords: ['conserje', 'ph', 'edificio', 'mantenimiento', 'condominio'],
  },

  // 31–33 Salud y Farmacia
  {
    id: 'enfermero',
    number: 31,
    label: 'Enfermero / enfermera',
    categoryId: 'salud',
    keywords: ['enfermería', 'clínica', 'hospital', 'salud', 'idoneidad'],
  },
  {
    id: 'medico',
    number: 32,
    label: 'Médico',
    categoryId: 'salud',
    keywords: ['doctor', 'medicina', 'clínica', 'consulta', 'idoneidad'],
  },
  {
    id: 'tecnico_farmacia',
    number: 33,
    label: 'Técnico en farmacia',
    categoryId: 'salud',
    keywords: ['farmacia', 'medicamentos', 'recetas', 'dispensación'],
  },

  // 34–35 Educación y Tecnología
  {
    id: 'docente_profesor',
    number: 34,
    label: 'Docente / profesor',
    categoryId: 'educacion_tecnologia',
    keywords: ['maestro', 'profesor', 'docencia', 'escuela', 'tutor'],
  },
  {
    id: 'tecnico_informatica_soporte',
    number: 35,
    label: 'Técnico en informática / soporte técnico',
    categoryId: 'educacion_tecnologia',
    keywords: ['ti', 'soporte', 'redes', 'computadoras', 'help desk', 'sistemas'],
  },

  // Opción abierta adicional
  {
    id: OTHER_OCCUPATION_ID,
    label: 'OTRA PROFESIÓN U OFICIO',
    categoryId: 'otra',
    keywords: ['otra', 'personalizada', 'diferente', 'especialidad'],
    isCustom: true,
  },
] as const;

export const PANAMA_PROVINCES: readonly string[] = [
  'Panamá',
  'Panamá Oeste',
  'Colón',
  'Chiriquí',
  'Veraguas',
  'Coclé',
  'Herrera',
  'Los Santos',
  'Bocas del Toro',
  'Darién',
  'Comarca Ngäbe-Buglé',
  'Comarca Guna Yala',
  'Comarca Emberá-Wounaan',
  'Remoto (Panamá)',
] as const;

export function getOccupationById(id: string): OccupationItem | undefined {
  return OCCUPATIONS.find((item) => item.id === id);
}

export function getCategoryById(id: OccupationCategoryId): OccupationCategory | undefined {
  return OCCUPATION_CATEGORIES.find((cat) => cat.id === id);
}

export function getOccupationsByCategory(categoryId: OccupationCategoryId): OccupationItem[] {
  return OCCUPATIONS.filter((item) => item.categoryId === categoryId);
}

export function formatOccupationLabel(occupationId: string, customOccupation?: string): string {
  if (occupationId === OTHER_OCCUPATION_ID && customOccupation?.trim()) {
    return customOccupation.trim();
  }
  return getOccupationById(occupationId)?.label ?? 'Profesión u oficio';
}

export function countCoreOccupations(): number {
  return OCCUPATIONS.filter((item) => !item.isCustom).length;
}
