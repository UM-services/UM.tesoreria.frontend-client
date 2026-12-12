export interface FacultadOpcion {
  facultadId: number;
  nombre: string;
}

export interface SedeOpcion {
  geograficaId: number;
  nombre: string;
}

export interface TipoChequeraOpcion {
  tipoChequeraId: number;
  nombre: string;
}

export interface LectivoOpcion {
  lectivoId: number;
  nombre: string;
}

export interface ReemplazoChequeraRequest {
  facultadId: number;
  tipoChequeraId: number;
  chequeraSerieId: number;
  facultadIdNueva: number;
  tipoChequeraIdNueva: number;
  chequeraSerieIdNueva: number;
}

export interface ChequeraReemplazada {
  chequeraReemplazoId: number;
  facultadId: number;
  tipoChequeraId: number;
  chequeraSerieId: number;
  personaId: number;
  documentoId: number;
  lectivoId: number;
  arancelTipoId: number | null;
  geograficaId: number | null;
  fecha: string | null;
}

/** Estado de habilitación manual de una persona en una facultad (`tesestado`). */
export interface HabilitacionDeudor {
  existe: boolean;
  tesoreriaEstadoId: number | null;
  deudaActual: number | null;
  manual: boolean;
  /** Día calendario `yyyy-MM-dd`. */
  fechaTope: string | null;
  observaciones: string;
}

export interface SolicitudHabilitacionDeudor {
  manual: boolean;
  /** Día calendario `yyyy-MM-dd`. */
  fechaTope: string;
  observaciones: string;
}
