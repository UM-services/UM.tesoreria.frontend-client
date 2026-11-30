/**
 * Bandeja de control de envíos: chequeras enviadas y pendientes por lectivo, facultad y sede.
 *
 * El estado binario sale de `chequera_serie.enviado` (fuente de verdad, incluye envíos
 * históricos); el ledger de envío aporta el motivo, la fecha, el origen y el último error.
 */

export type BandejaEnvioEstado = 'ENVIADA' | 'PENDIENTE' | 'FALLIDA' | 'OMITIDA';

export interface BandejaEnvioResumen {
  lectivoId: number;
  facultadId: number;
  geograficaId: number;
  total: number;
  enviadas: number;
  pendientes: number;
  sinCorreo: number;
  fallidas: number;
  omitidas: number;
  ultimoEnvio: string | null;
  jobId: number | null;
  jobEstado: string | null;
}

export interface BandejaEnvioItem {
  chequeraId: number;
  numero: string;
  facultadId: number;
  tipoChequeraId: number;
  chequeraSerieId: number;
  geograficaId: number;
  personaId: number;
  documentoId: number;
  personaNombre: string;
  tipoChequera: string | null;
  emailPersonal: string | null;
  emailInstitucional: string | null;
  emailPersonalValido: boolean;
  emailInstitucionalValido: boolean;
  estado: BandejaEnvioEstado;
  motivo: string | null;
  fechaEnvio: string | null;
  origen: string | null;
  intentos: number;
  ultimoError: string | null;
}

export interface BandejaEnvioPagina {
  items: BandejaEnvioItem[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface BandejaEnvioFiltro {
  lectivoId: number;
  facultadId?: number | null;
  geograficaId?: number | null;
  estado?: BandejaEnvioEstado | null;
  texto?: string | null;
  page: number;
  size: number;
}

export interface BandejaEnvioResumenFiltro {
  lectivoId: number;
  facultadId?: number | null;
  geograficaId?: number | null;
}

/** Etiqueta legible del estado de la chequera en la bandeja. */
export function etiquetaEstado(estado: BandejaEnvioEstado | null): string {
  switch (estado) {
    case 'ENVIADA':
      return 'Enviada';
    case 'PENDIENTE':
      return 'Pendiente';
    case 'FALLIDA':
      return 'Fallida';
    case 'OMITIDA':
      return 'Omitida';
    default:
      return '—';
  }
}

/** Motivo del ledger en lenguaje operativo. */
export function etiquetaMotivo(motivo: string | null): string {
  switch (motivo) {
    case 'SIN_CORREOS':
      return 'Sin correos válidos';
    case 'SIN_CUOTAS':
      return 'Sin cuotas pendientes';
    case 'RETENIDA':
      return 'Retenida';
    case 'OMITIDA':
      return 'Omitida';
    case 'FALLIDO':
      return 'Falló el envío';
    default:
      return motivo ?? '';
  }
}

/** Origen del envío según el ledger. */
export function etiquetaOrigen(origen: string | null): string {
  switch (origen) {
    case 'MANUAL':
      return 'Manual';
    case 'JOB':
      return 'Masivo';
    case 'SHIM':
      return 'Servicio';
    case 'HISTORICO':
      return 'Histórico';
    default:
      return '—';
  }
}

/** Estados que se pueden filtrar en el detalle. */
export const ESTADOS_BANDEJA: ReadonlyArray<{ valor: BandejaEnvioEstado; etiqueta: string }> = [
  { valor: 'ENVIADA', etiqueta: 'Enviadas' },
  { valor: 'PENDIENTE', etiqueta: 'Pendientes' },
  { valor: 'FALLIDA', etiqueta: 'Fallidas' },
  { valor: 'OMITIDA', etiqueta: 'Omitidas' },
];
