/**
 * Modelos del módulo Contratados. Los importes llegan como número y las fechas como ISO
 * (el core serializa `OffsetDateTime` con offset), igual que en el resto de los módulos.
 */

export interface Facultad {
  facultadId: number;
  nombre: string;
}

export interface Sede {
  geograficaId: number;
  nombre: string;
}

export interface Comprobante {
  comprobanteId: number;
  descripcion: string;
  tipoTransaccionId: number;
  ordenPago: number;
}

/** Contrato tal como lo devuelve core (`/contrato`). */
export interface Contrato {
  contratoId: number;
  personaId: string;
  documentoId: number;
  desde: string;
  hasta: string;
  facultadId: number;
  geograficaId: number;
  planId: number | null;
  materiaId: string | null;
  cargoMateriaId: number | null;
  primerVencimiento: string | null;
  cargo: string;
  montoFijo: number;
  canonMensual: number;
  canonMensualSinAjuste: number;
  canonMensualLetras: string;
  canonTotal: number;
  canonTotalLetras: string;
  meses: number;
  mesesLetras: string;
  ajuste: number;
}

/** Payload de alta/edición (legacy `clsMODContrato.makeParams`). */
export interface ContratoEditable {
  contratoId?: number;
  personaId: string;
  documentoId: number;
  desde: string;
  hasta: string;
  facultadId: number;
  geograficaId: number;
  planId: null;
  materiaId: null;
  cargoMateriaId: null;
  primerVencimiento: string | null;
  cargo: string;
  montoFijo: number;
  canonMensual: number;
  canonMensualSinAjuste: number;
  canonMensualLetras: string;
  canonTotal: number;
  canonTotalLetras: string;
  meses: number;
  mesesLetras: string;
  ajuste: number;
}

export interface ContratoPeriodo {
  contratoPeriodoId: number;
  contratoId: number;
  anho: number;
  mes: number;
  contratoFacturaId: number | null;
  contratoChequeId: number | null;
  importe: number;
  marcaTemporal: number;
}

export interface ContratoFactura {
  contratofacturaId: number;
  contratoId: number;
  comprobanteId: number;
  prefijo: number;
  numerocomprobante: number;
  fecha: string;
  importe: number;
  pendiente: number;
  excluido: number;
  acreditacion: string | null;
  envio: number;
  cbu: string;
}

export interface ContratoFacturaNueva {
  contratoId: number;
  comprobanteId: number;
  prefijo: number;
  numerocomprobante: number;
  fecha: string;
  importe: number;
  pendiente: number;
}

/** Curso de haberes (respuesta de haberes-core). */
export interface CursoHaberes {
  cursoId: number;
  nombre: string;
  facultadId: number;
  geograficaId: number;
  anual: number;
  semestre1: number;
  semestre2: number;
  facultad?: { nombre: string } | null;
  geografica?: { nombre: string } | null;
}

export interface CargoTipo {
  cargoTipoId: number;
  nombre: string;
  aCargo: number;
}

export interface CursoAsignado {
  cursoCargoContratadoId: number;
  curso: CursoHaberes;
  anho: number;
  mes: number;
  cargoTipo: CargoTipo;
  horasSemanales: number;
  horasTotales: number;
  acreditado: number;
}

export interface AjusteItem {
  contratoId: number;
  personaId: string;
  documentoId: number;
  facultadId: number;
  geograficaId: number;
  desde: string;
  hasta: string;
  canonActual: number;
  canonSinAjuste: number;
  canonNuevo: number;
}

export interface AjusteResultado {
  referencia: string;
  porcentaje: number;
  items: AjusteItem[];
  totalAntes: number;
  totalDespues: number;
  cantidad: number;
}

export interface PersonaBeneficiario {
  personaBeneficiarioId: number;
  personaUniqueId: number;
  documento: number;
  apellidoNombre: string;
  cuit: string;
  cbu: string;
}

export interface ContratoExcluido {
  personakey: string;
  personaId: string;
  documentoId: number;
  apellidonombre: string;
  total: number;
}

export interface ContratoEnvioResumen {
  acreditacion: string;
  envio: number;
  cantidad: number;
  total: number;
}

export interface AceptadoSantander {
  uniqueId: number;
  personaId: string;
  documentoId: number;
  apellidoNombre: string;
  numBeneficiario: number;
  cuil: string;
  cbu: string;
  importe: number;
}

export interface RechazoSantander {
  uniqueId: number;
  personaId: string;
  documentoId: number;
  apellidoNombre: string;
  motivo: string;
}

export interface AcreditacionPreview {
  referencia: string;
  envio: number;
  anho: number;
  mes: number;
  aceptados: AceptadoSantander[];
  rechazos: RechazoSantander[];
  total: number;
  cantidad: number;
}

export interface PersonaResumen {
  personaId: string;
  documentoId: number;
  apellido: string;
  nombre: string;
  cuit: string | null;
  cbu: string | null;
}
