import { PersonaBusqueda } from '@tesoreria/ui-layout';

export type { PersonaBusqueda };

export interface LectivoOpcion {
  lectivoId: number;
  nombre: string;
}

export interface DocumentoOpcion {
  documentoId: number;
  nombre: string;
}

export interface DomicilioFacturacion {
  domicilioId?: number;
  emailPersonal?: string | null;
  emailInstitucional?: string | null;
}

export interface ChequeraSerieFacturacion {
  chequeraId: number;
  facultadId: number;
  tipoChequeraId: number;
  chequeraSerieId: number;
  personaId: number | string;
  documentoId: number;
  lectivoId: number;
  alternativaId?: number | null;
  geograficaId?: number | null;
  facultad?: { nombre: string } | null;
  tipoChequera?: { nombre: string } | null;
  arancelTipo?: { descripcion: string } | null;
  geografica?: { nombre: string } | null;
}

export interface BajaFacturacion {
  bajaId: number;
}

export interface ChequeraSerieConBaja {
  serie: ChequeraSerieFacturacion;
  baja: BajaFacturacion | null;
}

export interface DelegacionFacturacionElectronica {
  chequeraFacturacionElectronicaId: number | null;
  chequeraId: number;
  cuit: string;
  razonSocial: string;
  domicilio: string;
  email: string;
  condicionIva: string;
}

export interface DelegacionRequest {
  cuit: string;
  razonSocial: string;
  domicilio: string;
  email: string;
  condicionIva: string;
}

export interface ReciboFacturacionElectronica {
  facturacionElectronicaId: number;
  chequeraPagoId: number;
  comprobanteId: number;
  numeroComprobante: number;
  comprobante?: { descripcion: string } | null;
  apellido: string;
  nombre: string;
  cuit: string;
  condicionIva: string;
  importe: number;
  cae: string;
  fechaRecibo: string | null;
  fechaVencimientoCae?: string | null;
  enviada: number;
  retries: number;
}

export interface PagoFacturacionElectronica {
  chequeraPagoId: number;
  alternativaId: number;
  fecha: string | null;
  importe: number;
  idMercadoPago: string | null;
  producto?: { nombre: string } | null;
  tipoPago?: { nombre: string } | null;
  chequeraCuota?: {
    mes: number;
    anho: number;
    vencimiento1: string | null;
    importe1: number;
  } | null;
}

export interface DetalleFacturacionElectronica {
  delegacion: DelegacionFacturacionElectronica | null;
  recibos: ReciboFacturacionElectronica[];
  pagos: PagoFacturacionElectronica[];
}

export interface ChequeraPagoMercadoPago {
  chequeraPagoId: number;
  facultadId: number;
  tipoChequeraId: number;
  chequeraSerieId: number;
}

export interface EnvioReciboRespuesta {
  mensaje: string;
}

export const CONDICIONES_IVA = [
  'Consumidor Final',
  'Exento',
  'Exportación',
  'Monotributista',
  'Responsable Inscripto',
  'Responsable No Inscripto',
] as const;
