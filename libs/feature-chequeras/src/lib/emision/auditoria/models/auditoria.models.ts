/**
 * Auditoría de envíos por documento.
 *
 * Combina el ledger de envío (solicitud), los jobs masivos, las confirmaciones del sender y la
 * copia de lo impreso (`chequera_c_impresion` / `chequera_d_impresion`). Los eventos son
 * `ENVIO`, `IMPRESION` o `CONTROL` (marcas agrupadas por día).
 */

export type AuditoriaEventoTipo = 'ENVIO' | 'IMPRESION' | 'CONTROL';

export interface AuditoriaCuota {
  productoId: number | null;
  alternativaId: number | null;
  cuotaId: number | null;
  titulo: string | null;
  mes: number | null;
  anio: number | null;
  cuotas: number | null;
  total: number | null;
  vencimiento1: string | null;
  importe1: number | null;
  vencimiento2: string | null;
  importe2: number | null;
  vencimiento3: string | null;
  importe3: number | null;
}

export interface AuditoriaEvento {
  tipo: AuditoriaEventoTipo;
  subtipo: string | null;
  fecha: string | null;
  fechaHasta: string | null;
  estado: string | null;
  origen: string | null;
  jobId: number | null;
  operador: string | null;
  intentos: number | null;
  mensaje: string | null;
  cantidad: number | null;
  referenciaId: number | null;
  becaPorcentaje: number | null;
  becaResolucion: string | null;
  becaFecha: string | null;
  cuotas: AuditoriaCuota[];
}

export interface AuditoriaEnvio {
  chequeraId: number;
  facultadId: number;
  facultadNombre: string | null;
  tipoChequeraId: number;
  chequeraSerieId: number;
  lectivoId: number;
  lectivoNombre: string | null;
  geograficaId: number | null;
  tipoChequera: string | null;
  personaNombre: string | null;
  enviado: boolean;
  estado: string;
  solicitudEstado: string | null;
  ultimoEnvio: string | null;
  destinatarios: string[];
  eventos: AuditoriaEvento[];
}

/** Aviso por chequera: el texto y la severidad con la que se pinta. */
export interface AvisoChequera {
  texto: string;
  tipo: 'ok' | 'warn' | 'error';
}

export interface AuditoriaEnvioFiltro {
  personaId: string;
  documentoId?: number;
  lectivoId?: number;
}

export interface ReenvioChequeraResponse {
  solicitudId: string;
  chequeraId: number;
  estado: string;
  intentos: number;
  enviadoAt: string | null;
}

export function numeroChequera(envio: AuditoriaEnvio): string {
  return `${envio.facultadId}/${envio.tipoChequeraId}/${envio.chequeraSerieId}`;
}

/**
 * Rótulo de la beca de una copia impresa. `null` cuando el snapshot no tiene beca.
 * El porcentaje manda; una resolución sin porcentaje también se anuncia como beca.
 */
export function etiquetaBeca(evento: AuditoriaEvento): string | null {
  const porcentaje = evento.becaPorcentaje ?? 0;
  if (porcentaje > 0) {
    return `Beca ${Number(porcentaje.toFixed(2))} %`;
  }
  return evento.becaResolucion?.trim() ? 'Beca' : null;
}

export function nombreFacultad(envio: AuditoriaEnvio): string {
  return envio.facultadNombre ?? `Facultad ${envio.facultadId}`;
}

export function nombreTipoChequera(envio: AuditoriaEnvio): string {
  return envio.tipoChequera ?? `Tipo ${envio.tipoChequeraId}`;
}

export function nombreLectivo(envio: AuditoriaEnvio): string {
  return envio.lectivoNombre ?? `Lectivo ${envio.lectivoId}`;
}

/**
 * Estado que se muestra en el badge: mientras un reenvío está en curso la solicitud manda,
 * porque `estado` prioriza el flag histórico `serie.enviado` y seguiría diciendo «Enviada».
 */
export function estadoVisible(envio: AuditoriaEnvio): string {
  if (envio.solicitudEstado === 'PENDIENTE') {
    return 'PENDIENTE';
  }
  if (envio.solicitudEstado === 'ENVIANDO') {
    return 'EN_PROCESO';
  }
  return envio.estado;
}

/** Estados de la solicitud que cierran el polling de un reenvío. */
export function esEstadoTerminalSolicitud(estado: string | null): boolean {
  return (
    estado === 'ENVIADO' ||
    estado === 'FALLIDO' ||
    estado === 'OMITIDA' ||
    estado === 'SIN_CORREOS' ||
    estado === 'SIN_CUOTAS' ||
    estado === 'RETENIDA'
  );
}

export function etiquetaEvento(tipo: AuditoriaEventoTipo): string {
  switch (tipo) {
    case 'ENVIO':
      return 'Envío';
    case 'IMPRESION':
      return 'Impresión';
    case 'CONTROL':
      return 'Confirmación';
  }
}

/**
 * Detalle de la transición del ledger. Las tareas históricas del masivo no lo traen y muestran
 * el rótulo genérico "Envío".
 */
export function etiquetaSubtipo(subtipo: string | null): string | null {
  switch (subtipo) {
    case 'SOLICITUD':
      return 'Solicitud';
    case 'REENVIO':
      return 'Reenvío';
    case 'ENVIADO':
      return 'Enviado';
    case 'FALLIDO':
      return 'Fallido';
    case 'OMITIDO':
      return 'Omitido';
    default:
      return null;
  }
}

export function etiquetaEstado(estado: string | null): string {
  switch (estado) {
    case 'ENVIADA':
      return 'Enviada';
    case 'PENDIENTE':
      return 'Pendiente';
    case 'EN_PROCESO':
      return 'En proceso';
    case 'FALLIDA':
    case 'FALLIDO':
      return 'Fallida';
    case 'ERROR_SMTP':
      return 'Error SMTP';
    case 'OMITIDA':
    case 'SIN_CORREOS':
    case 'SIN_CUOTAS':
    case 'RETENIDA':
      return 'Omitida';
    case 'ENVIADO':
      return 'Enviada';
    case 'ENCOLADA':
      return 'Encolada';
    default:
      return estado ?? '—';
  }
}

export function esEstadoConProblema(estado: string | null): boolean {
  return estado === 'FALLIDA' || estado === 'FALLIDO' || estado === 'ERROR_SMTP';
}

export function etiquetaOrigen(origen: string | null): string {
  switch (origen) {
    case 'JOB':
      return 'Masivo';
    case 'SHIM':
      return 'Individual (legacy)';
    case 'MANUAL':
      return 'Manual';
    default:
      return origen ?? '—';
  }
}
