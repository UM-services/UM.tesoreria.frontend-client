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

export interface TipoChequeraSedeOpcion {
  tipoChequeraId: number;
  nombre: string;
  prefijo?: string;
  geograficaId?: number;
  claseChequeraId?: number;
}

export const MESES = [
  { id: 1, nombre: 'Enero' },
  { id: 2, nombre: 'Febrero' },
  { id: 3, nombre: 'Marzo' },
  { id: 4, nombre: 'Abril' },
  { id: 5, nombre: 'Mayo' },
  { id: 6, nombre: 'Junio' },
  { id: 7, nombre: 'Julio' },
  { id: 8, nombre: 'Agosto' },
  { id: 9, nombre: 'Septiembre' },
  { id: 10, nombre: 'Octubre' },
  { id: 11, nombre: 'Noviembre' },
  { id: 12, nombre: 'Diciembre' },
];

export interface ConsultaReporte {
  titulo: string;
  columnas: string[];
  filas: (string | number | null)[][];
}

export interface DeudorChequera {
  personaId: number;
  documentoId: number;
  apellido: string;
  nombre: string;
  apellidoNombre: string;
  facultadId: number;
  tipoChequeraId: number;
  chequeraSerieId: number;
  chequeraId: number | null;
  lectivoId: number;
  geograficaId: number;
  cuotasDeuda: number;
  importeDeuda: number;
}
