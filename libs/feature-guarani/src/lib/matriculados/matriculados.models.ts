export interface ResponsableAcademica {
  responsableAcademica: number;
  nombre: string;
  codigo?: string;
  responsableAcademicaTipo?: number;
}

export interface UbicacionGuarani {
  ubicacion: number;
  nombre: string;
  ubicacionTipo?: number;
}

export interface PropuestaTipo {
  propuestaTipo: number;
  descripcion: string;
}

export interface PropuestaRel {
  propuesta: number;
  nombre: string;
  nombreAbreviado?: string;
  codigo?: string;
  propuestaTipo?: number;
}

export interface PropuestaResponsableAcademica {
  propuesta: number;
  responsableAcademica: number;
  propuestaRel?: PropuestaRel;
}

export interface Lectivo {
  anioAcademico: number;
  nombre: string;
}

export interface MatriculadosRequest {
  responsableAcademicaId: number | null;
  ubicacionId: number | null;
  anioAcademico: number | null;
  propuestaTipo: number | null;
  propuesta: number | null;
  incluirPasivos: boolean;
}

export interface MateriaMatriculada {
  materia: string;
  codigo?: string;
  comision?: string;
  periodo?: string;
  periodoNombre?: string;
  periodoLectivo?: number;
  periodoLectivoNombre?: string;
  anioPlan?: number;
  anioCursada?: number;
  estado?: string;
  fechaInscripcion?: string;
}

export interface Matriculado {
  persona: number;
  documento?: string;
  tipoDocumento?: string;
  apellido: string;
  nombres: string;
  alumno: number;
  propuesta: number;
  propuestaNombre: string;
  propuestaTipo?: number;
  propuestaTipoNombre?: string;
  plan?: number;
  planVersion?: number;
  planNombre?: string;
  planVersionNombre?: string;
  ubicacion?: number;
  sede?: string;
  calidad?: string;
  situacionAsp?: number;
  estado?: string;
  fechaInscripcion?: string;
  cantidadMaterias: number;
  materias: MateriaMatriculada[];
}

export interface MatriculadosResponse {
  responsableAcademicaId: number;
  responsableAcademicaNombre?: string;
  ubicacionId: number;
  ubicacionNombre?: string;
  anioAcademico: number;
  total: number;
  conMaterias: number;
  sinMaterias: number;
  alumnos: Matriculado[];
}

/** Asociación sede Guaraní ↔ sede Tesium, administrada en core. */
export interface GuaraniUbicacion {
  guaraniUbicacionId: number;
  ubicacion: number;
  geograficaId: number;
}

export interface ArancelSemestre {
  curso?: number;
  cantidad?: number;
  cursa?: number;
  limite?: number;
  tipo?: string;
}

export interface ArancelAlumnoCalculo {
  alumno: number;
  persona?: number;
  semestre1?: ArancelSemestre;
  semestre2?: ArancelSemestre;
  advertencias?: string[];
}

export interface ArancelLoteAlumno {
  alumno: number;
  persona?: number;
  documento?: string;
  planVersion?: number;
}

export interface ArancelLoteRequest {
  anioAcademico: number;
  responsableAcademicaId: number;
  ubicacionId: number | null;
  alumnos: ArancelLoteAlumno[];
}
