// Roles del sistema
export const ROLES = {
  OPERADOR: "operador",
  JEFE_TURNO: "jefe_turno",
  INGENIERO: "ingeniero",
  SUPERINTENDENTE: "superintendente"
};

// Tipos de operador
export const TIPOS_OPERADOR = {
  PERFORISTA: "perforista",
  OPERADOR_CARGADOR: "operador_cargador",
  OPERADOR_DUMPER: "operador_dumper",
  MECANICO: "mecanico",
  BODEGUERO: "bodeguero",
  COCINERO: "cocinero",
  CAPATAZ: "capataz"
};

export const TIPO_OPERADOR_LABELS = {
  perforista: "Perforista",
  operador_cargador: "Operador Cargador",
  operador_dumper: "Operador Dumper",
  mecanico: "Mecánico",
  bodeguero: "Bodeguero",
  cocinero: "Cocinero",
  capataz: "Capataz"
};

// Jerarquía: quién supervisa a quién
export const JERARQUIA = {
  [ROLES.OPERADOR]: ROLES.JEFE_TURNO,
  [ROLES.JEFE_TURNO]: ROLES.INGENIERO,
  [ROLES.INGENIERO]: ROLES.SUPERINTENDENTE,
  [ROLES.SUPERINTENDENTE]: null
};

// Nivel jerárquico (mayor = más autoridad)
export const NIVEL_ROL = {
  [ROLES.OPERADOR]: 1,
  [ROLES.JEFE_TURNO]: 2,
  [ROLES.INGENIERO]: 3,
  [ROLES.SUPERINTENDENTE]: 4
};

// Estados de datos
export const DATA_STATUS = {
  DRAFT: "draft",
  SUBMITTED: "submitted",
  APPROVED_L2: "approved_L2",
  APPROVED_L3: "approved_L3",
  FINAL: "final",
  REJECTED: "rejected"
};

export const STATUS_LABELS = {
  draft: "Borrador",
  submitted: "Enviado",
  approved_L2: "Aprobado (Jefe)",
  approved_L3: "Aprobado (Ingeniero)",
  final: "Aprobado Final",
  rejected: "Rechazado"
};

export const STATUS_COLORS = {
  draft: "gray",
  submitted: "amber",
  approved_L2: "blue",
  approved_L3: "blue",
  final: "green",
  rejected: "red"
};

// Métodos de distribución de tonelaje
export const METODOS_DISTRIBUCION = {
  LINEAL: "lineal",
  CURVA_S: "curva_s",
  MANUAL: "manual"
};

export const METODO_DISTRIBUCION_LABELS = {
  lineal: "Lineal / Homogénea",
  curva_s: "Curva S",
  manual: "Manual"
};

// Demo config con usuarios
export const DEMO_CONFIG = {
  nombre_faena: "Mina El Cobre",
  usuarios: [
    { id: "u_sup", nombre: "María González", rol: "superintendente", tipo_operador: null, supervisor_id: null, activo: true, pin: "1234" },
    { id: "u_ing", nombre: "Pedro Ramírez", rol: "ingeniero", tipo_operador: null, supervisor_id: "u_sup", activo: true, pin: "2345" },
    { id: "u_jefe", nombre: "Luis Morales", rol: "jefe_turno", tipo_operador: null, supervisor_id: "u_ing", activo: true, pin: "3456" },
    { id: "u_perf", nombre: "Juan Pérez", rol: "operador", tipo_operador: "perforista", supervisor_id: "u_jefe", activo: true, pin: "4567" },
    { id: "u_carg", nombre: "Carlos López", rol: "operador", tipo_operador: "operador_cargador", supervisor_id: "u_jefe", activo: true, pin: "5678" },
    { id: "u_dump", nombre: "Miguel Torres", rol: "operador", tipo_operador: "operador_dumper", supervisor_id: "u_jefe", activo: true, pin: "6789" },
    { id: "u_mec", nombre: "Roberto Díaz", rol: "operador", tipo_operador: "mecanico", supervisor_id: "u_jefe", activo: true, pin: "7890" },
    { id: "u_bod", nombre: "Andrés Muñoz", rol: "operador", tipo_operador: "bodeguero", supervisor_id: "u_jefe", activo: true, pin: "8901" },
    { id: "u_coc", nombre: "Felipe Soto", rol: "operador", tipo_operador: "cocinero", supervisor_id: "u_jefe", activo: true, pin: "9012" },
    { id: "u_cap", nombre: "Diego Flores", rol: "operador", tipo_operador: "capataz", supervisor_id: "u_jefe", activo: true, pin: "0123" },
  ],
  puntos_explotacion: [
    { id: "p1", nombre: "Punto Norte", sector: "Sector A", ley_estimada_porcentaje: 1.2, tipo_mineral: "Cobre" },
    { id: "p2", nombre: "Punto Sur", sector: "Sector B", ley_estimada_porcentaje: 0.9, tipo_mineral: "Cobre" },
  ],
  maquinarias: [
    { id: "m1", tipo: "dumper", marca: "Caterpillar", modelo: "AD30", costo_hora: 85000, capacidad_m3: 15 },
    { id: "m2", tipo: "cargador", marca: "Komatsu", modelo: "WA380", costo_hora: 72000, capacidad_m3: 3.2 },
    { id: "m3", tipo: "perforadora", marca: "Atlas Copco", modelo: "D65", costo_hora: 95000, capacidad_m3: 0 },
  ],
  personal: [
    { id: "w1", nombre: "Juan Pérez", cargo: "Operador Perforadora", costo_dia: 45000, turno: "dia" },
    { id: "w2", nombre: "Carlos López", cargo: "Operador Cargador", costo_dia: 42000, turno: "dia" },
    { id: "w3", nombre: "Miguel Torres", cargo: "Operador Dumper", costo_dia: 42000, turno: "dia" },
    { id: "w4", nombre: "Roberto Díaz", cargo: "Tronador", costo_dia: 55000, turno: "dia" },
    { id: "w5", nombre: "Andrés Muñoz", cargo: "Ayudante", costo_dia: 32000, turno: "dia" },
    { id: "w6", nombre: "Felipe Soto", cargo: "Ayudante", costo_dia: 32000, turno: "dia" },
  ],
  explosivos_catalogo: [
    { id: "e1", nombre: "ANFO", unidad: "kg", costo_unitario: 850 },
    { id: "e2", nombre: "Emulsión", unidad: "kg", costo_unitario: 1200 },
    { id: "e3", nombre: "Cordón detonante", unidad: "m", costo_unitario: 450 },
    { id: "e4", nombre: "Detonadores", unidad: "unidad", costo_unitario: 3500 },
  ],
  tarifas_enami: { precio_base_lb_usd: 4.15, tipo_cambio_usd_clp: 920, maquila_usd_ton: 210, castigos: {} },
  gastos_generales_dia: 850000,
  costo_combustible_litro: 980,
};

export const EMPTY_REPORT = {
  fecha: null, turno: "dia", clima: "", observaciones_generales: "",
  asistencia: [], operaciones_por_punto: [],
  combustible: { diesel_litros: 0, asignacion: [] }, gastos_adicionales: [], cerrado: false,
};
