/**
 * Generación masiva de borradores sobre las chequeras de una facultad y sede y emisión previa al
 * envío. El job vive en el core: `chequera_generacion_job` + `chequera_generacion_job_tarea`.
 */

export type GeneracionEtapa = 'BORRADORES' | 'EMISION';

export type GeneracionJobEstado = 'PENDIENTE' | 'EN_PROCESO' | 'COMPLETADO' | 'CANCELADO' | 'ERROR';

export type GeneracionTareaEstado =
  | 'PENDIENTE'
  | 'BORRADOR_CREADO'
  | 'BORRADOR_REUTILIZADO'
  | 'EMITIDA'
  | 'OMITIDA'
  | 'ERROR';

export interface GeneracionFiltro {
  lectivoId: number;
  facultadId: number;
  geograficaId: number;
  claseChequeraId?: number | null;
  tipoChequeraId?: number | null;
  soloNoEnviadas: boolean;
  chequeraSerieIds?: number[] | null;
  forzarDeuda?: boolean;
  motivoOverride?: string | null;
  borradorIds?: number[] | null;
}

export interface GeneracionEmisionRequest {
  borradorIds: number[] | null;
  forzarDeuda: boolean;
  motivoOverride: string | null;
}

export interface GeneracionPadronItem {
  chequeraId: number;
  personaId: number;
  documentoId: number;
  personaNombre: string | null;
  facultadId: number;
  tipoChequeraId: number;
  tipoChequeraNombre: string | null;
  claseChequeraId: number | null;
  claseChequeraNombre: string | null;
  chequeraSerieId: number;
  cursoId: number | null;
  arancelTipoId: number | null;
  arancelTipoNombre: string | null;
  alternativaId: number | null;
  enviado: number | null;
  borradorAbiertoId: number | null;
}

export interface GeneracionJob {
  jobId: number;
  etapa: GeneracionEtapa;
  jobOrigenId: number | null;
  lectivoId: number;
  facultadId: number;
  geograficaId: number;
  claseChequeraId: number | null;
  tipoChequeraId: number | null;
  soloNoEnviadas: boolean;
  forzarDeuda: boolean;
  motivoOverride: string | null;
  estado: GeneracionJobEstado;
  totalTareas: number;
  tareasOk: number;
  tareasOmitidas: number;
  tareasError: number;
  tareasPendientes: number;
  usuarioId: number | null;
  usuarioLogin: string | null;
  iniciado: string | null;
  finalizado: string | null;
  mensaje: string | null;
  ultimaChequeraId: number | null;
}

export interface GeneracionJobTarea {
  tareaId: number;
  chequeraId: number | null;
  personaId: number;
  documentoId: number;
  facultadId: number;
  tipoChequeraId: number;
  chequeraSerieId: number | null;
  cursoId: number | null;
  personaNombre: string | null;
  borradorId: number | null;
  estado: GeneracionTareaEstado;
  codigo: string | null;
  mensaje: string | null;
  finalizado: string | null;
}

export interface GeneracionJobDetalle {
  job: GeneracionJob;
  tareas: GeneracionJobTarea[];
}

export interface GeneracionLectivoOpcion {
  lectivoId: number;
  nombre: string;
}

export interface GeneracionSedeOpcion {
  geograficaId: number;
  nombre: string;
}

export interface GeneracionFacultadOpcion {
  facultadId: number;
  nombre: string;
}

export interface GeneracionClaseOpcion {
  claseChequeraId: number;
  nombre: string;
}

/** Estados finales: cortan el polling. */
export function jobFinalizado(job: GeneracionJob | null): boolean {
  return job?.estado === 'COMPLETADO' || job?.estado === 'CANCELADO' || job?.estado === 'ERROR';
}

export function numeroChequera(fila: GeneracionPadronItem): string {
  return `${fila.facultadId}/${fila.tipoChequeraId}/${fila.chequeraSerieId}`;
}

export function numeroTarea(tarea: GeneracionJobTarea): string {
  return `${tarea.facultadId}/${tarea.tipoChequeraId}/${tarea.chequeraSerieId ?? 'nueva'}`;
}

export function etiquetaEtapa(etapa: GeneracionEtapa | null): string {
  return etapa === 'EMISION' ? 'Emisión de chequeras' : 'Generación de borradores';
}
