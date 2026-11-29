/**
 * Proceso encadenado por facultad y sede: emite los borradores abiertos, extiende los débitos y
 * envía las chequeras no enviadas. Un proceso por par; pares distintos corren en paralelo.
 */

export type ProcesoEstado =
  | 'PENDIENTE'
  | 'EMITIENDO'
  | 'EXTENDIENDO'
  | 'ENVIANDO'
  | 'COMPLETADO'
  | 'CANCELADO'
  | 'ERROR';

export interface ProcesoParRequest {
  facultadId: number;
  geograficaId: number;
}

export interface ProcesoRequest {
  lectivoId: number;
  pares: ProcesoParRequest[];
  claseChequeraId?: number | null;
  soloNoEnviadas?: boolean;
  codigoBarras?: boolean;
  origen?: string;
}

export interface Proceso {
  procesoId: number;
  lectivoId: number;
  facultadId: number;
  geograficaId: number;
  claseChequeraId: number | null;
  origen: string;
  soloNoEnviadas: boolean;
  codigoBarras: boolean;
  estado: ProcesoEstado;
  jobEmisionId: number | null;
  jobDebitosId: number | null;
  jobMailingId: number | null;
  totalBorradores: number;
  emitidasOk: number;
  emitidasOmitidas: number;
  emitidasError: number;
  debitosOk: number;
  debitosError: number;
  enviadasOk: number;
  enviadasOmitidas: number;
  enviadasError: number;
  usuarioId: number | null;
  usuarioLogin: string | null;
  iniciado: string | null;
  finalizado: string | null;
  mensaje: string | null;
}

export interface ProcesoDetalle {
  proceso: Proceso;
  estadoEmision: string | null;
  estadoDebitos: string | null;
  estadoMailing: string | null;
}

export const ESTADOS_TERMINALES: ProcesoEstado[] = ['COMPLETADO', 'CANCELADO', 'ERROR'];

export function procesoTerminado(proceso: Proceso | null | undefined): boolean {
  return proceso !== null && proceso !== undefined && ESTADOS_TERMINALES.includes(proceso.estado);
}

export function etiquetaEstado(estado: ProcesoEstado): string {
  switch (estado) {
    case 'PENDIENTE':
      return 'Pendiente';
    case 'EMITIENDO':
      return 'Emitiendo borradores';
    case 'EXTENDIENDO':
      return 'Extendiendo débitos';
    case 'ENVIANDO':
      return 'Enviando chequeras';
    case 'COMPLETADO':
      return 'Completado';
    case 'CANCELADO':
      return 'Cancelado';
    case 'ERROR':
      return 'Error';
  }
}

export function clavePar(facultadId: number, geograficaId: number): string {
  return `${facultadId}-${geograficaId}`;
}
