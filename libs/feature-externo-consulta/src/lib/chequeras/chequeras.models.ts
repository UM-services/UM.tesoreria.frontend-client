// Contratos del core-service consumidos por la vista (sólo los campos que se usan).

export interface FacultadAsignada {
  userId: number;
  facultadId: number;
  facultad?: {
    facultadId: number;
    nombre: string;
  } | null;
}

export interface SedeAsignada {
  userId: number;
  geograficaId: number;
  geografica?: {
    geograficaId: number;
    nombre: string;
  } | null;
}

export interface ClaseChequeraAsignada {
  userId: number;
  claseChequeraId: number;
  claseChequera?: {
    claseChequeraId: number;
    nombre: string;
  } | null;
}

export interface Documento {
  documentoId: number;
  nombre: string;
}

export interface Lectivo {
  lectivoId: number;
  nombre: string;
  fechaInicio?: string | null;
  fechaFinal?: string | null;
}

/** Campos usados de `chequeraSerie/unique/...` y `chequeraSerie/bynumber/...`. */
export interface ChequeraPorNumero {
  facultadId: number;
  tipoChequeraId: number;
  chequeraSerieId: number;
  personaId: number | string;
  documentoId: number;
  lectivoId: number;
}

/**
 * Serie completa que devuelve `chequeraSerie/unique/...`. El `PUT` del core
 * reemplaza todos los campos, así que se guarda el objeto tal cual llegó y sólo
 * se cambian las observaciones.
 */
export interface ChequeraSerie extends ChequeraPorNumero {
  chequeraId: number;
  geograficaId: number | null;
  alternativaId: number;
  observaciones: string | null;
  [campo: string]: unknown;
}

/** Fila de `personaSuspendido/unique/...`: la persona no puede operar en la sede. */
export interface PersonaSuspendido {
  personaSuspendidoId: number;
  personaId: number;
  documentoId: number;
  facultadId: number;
  geograficaId: number | null;
  notificado?: number | null;
}

export interface SolicitudSuspension {
  personaId: number;
  documentoId: number;
  facultadId: number;
  geograficaId: number | null;
  notificado: number;
}

export interface RecalcularPagadoResultado {
  cuotas: number;
}

export type EstadoDeuda = 'CON_DEUDA_VENCIDA' | 'SIN_DEUDA_VENCIDA';

/** Fila de `chequeraSerie/usuario/{userId}/lectivo/{lectivoId}/asignaciones`. */
export interface ChequeraEstado {
  chequeraId: number;
  facultadId: number;
  facultad: string | null;
  tipoChequeraId: number;
  tipoChequera: string | null;
  chequeraSerieId: number;
  personaId: number;
  documentoId: number;
  titular: string | null;
  lectivoId: number;
  geograficaId: number | null;
  alternativaId: number;
  becaPorcentaje?: number | null;
  /** Marca HPUM de la chequera (`chequera_serie.hpum`), ya resuelta a booleano por el core. */
  hpum?: boolean | null;
  importeDeuda: number;
  cuotasDeuda: number;
  estadoDeuda: EstadoDeuda;
}

/**
 * Página de Spring Data. Según la configuración del serializador, los totales vienen en la
 * raíz o dentro de `page`.
 */
export interface Pagina<T> {
  content: T[];
  totalElements?: number;
  number?: number;
  page?: {
    size: number;
    number: number;
    totalElements: number;
    totalPages: number;
  };
}

export type EstadoCuota = 'BAJA' | 'COMPENSADA' | 'PAGADA' | 'A_DEFINIR' | 'VENCIDA' | 'PENDIENTE';

/** Cuota de `chequera/estado/...`. Los pagos son del primer pago; `null` si está impaga. */
export interface CuotaEstado {
  cuotaId: number;
  mes: number | null;
  anho: number | null;
  primerVencimiento: string | null;
  importe: number | null;
  ordenPago: number | null;
  fechaPago: string | null;
  importePagado: number | null;
  referenciaPago: string | null;
  estado: EstadoCuota;
}

export interface ProductoEstado {
  productoId: number;
  nombre: string;
  tituloCuota: string | null;
  totalCuotas: number;
  total: number;
  pagado: number;
  deuda: number;
  cuotas: CuotaEstado[];
}

export interface DebitoEstado {
  cuotaId: number;
  importe: number | null;
  fechaVencimiento: string | null;
  cbu: string | null;
  tipoDebito: string | null;
  fechaEnvio: string | null;
  rechazado: boolean;
  motivoRechazo: string | null;
}

export interface MateriaInscripta {
  materiaId: string;
  /** `null` si la facultad no pudo resolver el nombre (materia de otro plan). */
  nombre: string | null;
}

export interface PeriodoMaterias {
  /** `ANUAL`, `PRIMER_SEMESTRE`, `SEGUNDO_SEMESTRE` o `SIN_PERIODO`; otro valor se muestra como "Sin período". */
  periodo: string;
  materias: MateriaInscripta[];
}

export interface CursoMaterias {
  /** `null`: materias sin curso asignado. */
  curso: number | null;
  periodos: PeriodoMaterias[];
}

/**
 * Materias de grado de una fuente académica (SIUM hoy; Guaraní después), ya ordenadas por el core.
 * `GET materiasInscriptas/...` devuelve una lista con un elemento por fuente consultada (vacía si la
 * chequera no es de grado); es un endpoint aparte del estado para que una fuente lenta no lo demore:
 * curso, período y materia. `fuente` y `estado` son texto abierto: el core puede sumar valores sin
 * coordinar despliegues. Con `estado` distinto de `OK`, `cursos` es `[]` y el resto de los datos es `null`.
 */
export interface MateriasEstado {
  fuente: string;
  /** `OK`, `SIN_INSCRIPCION` o `NO_DISPONIBLE`; un valor desconocido se trata como `NO_DISPONIBLE`. */
  estado: string;
  /** Curso de la inscripción tal cual; `0` es "Sin cursar". */
  cursoInscripcion: number | null;
  plan: string | null;
  carrera: string | null;
  observaciones: string | null;
  cursos: CursoMaterias[];
}

/** Respuesta de `chequera/estado/...`: la misma fuente que el PDF "Estado de Chequera". */
export interface EstadoChequera {
  facultadId: number;
  facultadNombre: string | null;
  tipoChequeraId: number;
  tipoChequeraNombre: string | null;
  chequeraSerieId: number;
  personaId: number | string;
  personaApellido: string | null;
  personaNombre: string | null;
  arancelTipoDescripcion: string | null;
  lectivoNombre: string | null;
  becaPorcentaje: number | null;
  tipoImpresionNombre: string | null;
  alternativaId: number;
  hpum: boolean;
  productos: ProductoEstado[];
  debitos: DebitoEstado[];
}

/** Respuesta de `chequeraCuota/deuda/...`. */
export interface DeudaChequera {
  total: number | null;
  deuda: number | null;
  cuotas: number | null;
  vencimiento1: string | null;
  importe1: number | null;
}