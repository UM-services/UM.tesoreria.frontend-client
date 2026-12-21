import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '@tesoreria/shared-api';

/** Filtros del listado; sólo el ejercicio es obligatorio. Fechas en `yyyy-MM-dd`. */
export interface OrdenPagoFiltro {
  ejercicioId: number;
  proveedorId?: number | null;
  desde?: string | null;
  hasta?: string | null;
  numeroValor?: number | null;
  texto?: string | null;
}

/** Fila de `POST /pagos/ordenPago/search`. */
export interface OrdenPagoResumen {
  proveedorMovimientoId: number;
  prefijo: number;
  numeroComprobante: number;
  proveedorId: number | null;
  proveedor: string | null;
  nombreBeneficiario: string | null;
  concepto: string | null;
  fechaComprobante: string | null;
  importe: number;
  fechaAnulacion: string | null;
  anulada: boolean;
  geograficaId: number | null;
}

export interface OrdenPagoDatos {
  nombreBeneficiario: string;
  concepto: string;
}

/**
 * Listado de órdenes de pago (legacy `frmListadoOrdenesPago`) y edición de su beneficiario y
 * concepto. El core acota el listado a la sede del usuario y rechaza la edición desde una sede.
 */
@Injectable({ providedIn: 'root' })
export class OrdenesPagoConsultaService {
  private readonly http = inject(HttpClient);
  private readonly coreUrl = inject(API_URL).replace(/\/auth\/?$/, '');

  buscar(filtro: OrdenPagoFiltro): Observable<OrdenPagoResumen[]> {
    return this.http.post<OrdenPagoResumen[]>(`${this.coreUrl}/pagos/ordenPago/search`, filtro);
  }

  actualizarDatos(
    proveedorMovimientoId: number,
    datos: OrdenPagoDatos,
  ): Observable<OrdenPagoResumen> {
    return this.http.put<OrdenPagoResumen>(
      `${this.coreUrl}/pagos/ordenPago/${proveedorMovimientoId}/datos`,
      datos,
    );
  }
}
