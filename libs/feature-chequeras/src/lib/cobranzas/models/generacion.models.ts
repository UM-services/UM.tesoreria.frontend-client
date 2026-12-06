export type CanalGeneracion =
  | 'PMC'
  | 'CLICK_PAGOS'
  | 'DEBITO_DIRECTO'
  | 'DEBITO_VISA'
  | 'PAGAR'
  | 'PAY_PER_TIC'
  | 'SANTANDER_EFECTIVO';

/** Tipo de publicación de Santander Efectivo: se escribe en la planilla (celda B11). */
export type TipoPublicacionSantander = 'ONLINE' | 'BATCH';

export const TIPOS_PUBLICACION_SANTANDER: readonly TipoPublicacionSantander[] = ['ONLINE', 'BATCH'];

export interface CanalGeneracionInfo {
  codigo: CanalGeneracion;
  slug: string;
  nombre: string;
  descripcion: string;
}

export const CANALES_GENERACION: readonly CanalGeneracionInfo[] = [
  {
    codigo: 'PMC',
    slug: 'pmc',
    nombre: 'PagoMisCuentas',
    descripcion: 'Archivo de facturación de PagoMisCuentas.',
  },
  {
    codigo: 'CLICK_PAGOS',
    slug: 'click-de-pagos',
    nombre: 'Click de Pagos',
    descripcion: 'Archivo de facturación de Click de Pagos.',
  },
  {
    codigo: 'DEBITO_DIRECTO',
    slug: 'debito-directo',
    nombre: 'Débito Directo',
    descripcion: 'Archivo de débitos por CBU y registro de control.',
  },
  {
    codigo: 'DEBITO_VISA',
    slug: 'debito-visa',
    nombre: 'Débito VISA',
    descripcion: 'Archivo de débitos automáticos por tarjeta VISA.',
  },
  {
    codigo: 'PAGAR',
    slug: 'pagar',
    nombre: 'PAGAR',
    descripcion: 'Archivo ZIP del ente PAGAR.',
  },
  {
    codigo: 'PAY_PER_TIC',
    slug: 'pay-per-tic',
    nombre: 'PayPerTIC',
    descripcion: 'Planilla XLSX de PayPerTIC.',
  },
  {
    codigo: 'SANTANDER_EFECTIVO',
    slug: 'santander-efectivo',
    nombre: 'Santander Efectivo',
    descripcion:
      'Planilla XLSX de publicación de deuda en efectivo de Santander. Se puede generar para todos o probar con una sola persona.',
  },
];

export function canalGeneracionPorSlug(slug: string): CanalGeneracionInfo | undefined {
  return CANALES_GENERACION.find(canal => canal.slug === slug);
}

export interface SolicitudGeneracion {
  desde: string;
  hasta: string;
  grupo?: number | null;
  soloSantander?: boolean;
  soloOtrosBancos?: boolean;
  descuento?: number | null;
  /** Filtro opcional de Santander Efectivo: DNI o legajo y tipo de documento de una persona. */
  personaId?: number | null;
  documentoId?: number | null;
  /** Sólo Santander Efectivo; sin valor el core usa ONLINE. */
  tipoPublicacion?: TipoPublicacionSantander | null;
}

export type SeveridadInconsistencia = 'BLOQUEANTE' | 'ADVERTENCIA';

export type CausaInconsistencia = 'CODIGO_BARRAS' | 'DATOS_CUOTA' | 'EXCLUSION';

/** Datos identificatorios de la cuota/chequera para ubicar el problema. */
export interface CuotaReferencia {
  chequeraId: number | null;
  facultadId: number | null;
  facultadNombre: string | null;
  tipoChequeraId: number | null;
  tipoChequeraNombre: string | null;
  chequeraSerieId: number | null;
  geograficaNombre: string | null;
  lectivoNombre: string | null;
  personaId: number | null;
  documentoId: number | null;
  personaNombre: string | null;
  productoId: number | null;
  productoNombre: string | null;
  alternativaId: number | null;
  cuotaId: number | null;
  mes: number | null;
  anho: number | null;
  vencimiento1: string | null;
  importe1: number | null;
  codigoBarras: string | null;
}

export interface InconsistenciaGeneracion {
  chequeraCuotaId: number | null;
  debitoId: number | null;
  descripcion: string;
  severidad: SeveridadInconsistencia | null;
  causa: CausaInconsistencia | null;
  referencia: CuotaReferencia | null;
}

/** Cuota completa para editar importes/vencimientos (GET /chequeraCuota/{id}). */
export interface CuotaDetalle {
  chequeraCuotaId: number;
  chequeraId: number | null;
  facultadId: number;
  tipoChequeraId: number;
  chequeraSerieId: number;
  productoId: number;
  alternativaId: number;
  cuotaId: number;
  mes: number | null;
  anho: number | null;
  arancelTipoId: number | null;
  vencimiento1: string | null;
  importe1: number | null;
  importe1Original: number | null;
  vencimiento2: string | null;
  importe2: number | null;
  importe2Original: number | null;
  vencimiento3: string | null;
  importe3: number | null;
  importe3Original: number | null;
  codigoBarras: string | null;
  i2Of5: string | null;
  pagado: number | null;
  baja: number | null;
  manual: number | null;
  compensada: number | null;
  tramoId: number | null;
}

export type CuotaActualizarRequest = Omit<CuotaDetalle, 'chequeraCuotaId'> & {
  chequeraCuotaId?: number;
};

export interface RecalcularBarrasLoteResponse {
  procesadas: number;
  recalculadas: number;
  omitidas: { chequeraCuotaId: number; motivo: string }[];
}

/** Cuerpo del 422 cuando la generación se bloquea por códigos de barras. */
export interface InconsistenciasBloqueoResponse {
  status: number;
  message: string;
  total: number;
  truncado: boolean;
  inconsistencias: InconsistenciaGeneracion[];
}

export interface LineaGeneracion {
  facultadId: number | null;
  tipoChequeraId: number | null;
  chequeraSerieId: number | null;
  productoId: number | null;
  alternativaId: number | null;
  cuotaId: number | null;
  mes: number | null;
  anho: number | null;
  importe: number | null;
  vencimiento1: string | null;
  vencimiento2: string | null;
  vencimiento3: string | null;
  facultadNombre: string | null;
  tipoChequeraNombre: string | null;
  geograficaNombre: string | null;
  personaNombre: string | null;
  productoNombre: string | null;
  lectivoNombre: string | null;
  debitoId: number | null;
  cbu: string | null;
  numeroTarjeta: string | null;
  fechaVencimiento: string | null;
}

export interface PreviewGeneracion {
  canal: CanalGeneracion;
  registros: number;
  total: number;
  excluidos: number;
  inconsistencias: InconsistenciaGeneracion[];
  lineas: LineaGeneracion[];
}

export interface ResultadoOperacionDebito {
  operacion: string;
  registros: number;
  omitidos: number;
}