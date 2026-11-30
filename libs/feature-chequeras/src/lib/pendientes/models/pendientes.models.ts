export interface PendienteChequera {
  personaId: number;
  documentoId: number;
  apellido: string;
  nombre: string;
  apellidoNombre: string;
  planId: number | null;
  planNombre: string;
  carreraId: number | null;
  carreraNombre: string;
  curso: number | null;
  observaciones: string;
}

export interface FacultadOpcion {
  facultadId: number;
  nombre: string;
}

export interface SedeOpcion {
  geograficaId: number;
  nombre: string;
}

export interface LectivoOpcion {
  lectivoId: number;
  nombre: string;
}
