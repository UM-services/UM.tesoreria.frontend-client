import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '@tesoreria/shared-api';

export type MotivoEliminable = 'ANULADA' | 'SUELDO_PENDIENTE';

/** Fila de `GET /pagos/ordenPago/eliminables/{ejercicioId}`. */
export interface OrdenEliminable {
  proveedorMovimientoId: number;
  prefijo: number;
  numeroComprobante: number;
  fechaComprobante: string | null;
  nombreBeneficiario: string | null;
  concepto: string | null;
  importe: number;
  fechaAnulacion: string | null;
  motivo: MotivoEliminable;
  geograficaId: number | null;
  ejercicioBloqueado: boolean;
}

export interface OrdenRechazada {
  proveedorMovimientoId: number;
  codigo: string;
  mensaje: string;
}

export interface ResultadoEliminacion {
  eliminadas: OrdenEliminable[];
  rechazadas: OrdenRechazada[];
}

/**
 * Mantenimiento: eliminación de órdenes de pago anuladas y de sueldos pendientes en 0
 * (legacy `frmEliminarOrdenPago`). El core revalida cada orden antes de borrar.
 */
@Injectable({ providedIn: 'root' })
export class EliminarOrdenPagoService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${inject(API_URL).replace(/\/auth\/?$/, '')}/pagos/ordenPago/eliminables`;

  candidatas(ejercicioId: number): Observable<OrdenEliminable[]> {
    return this.http.get<OrdenEliminable[]>(`${this.baseUrl}/${ejercicioId}`);
  }

  eliminar(proveedorMovimientoId: number): Observable<OrdenEliminable> {
    return this.http.delete<OrdenEliminable>(`${this.baseUrl}/${proveedorMovimientoId}`);
  }

  eliminarVarias(
    ejercicioId: number,
    proveedorMovimientoIds: number[],
  ): Observable<ResultadoEliminacion> {
    return this.http.post<ResultadoEliminacion>(`${this.baseUrl}/${ejercicioId}/eliminar`, {
      proveedorMovimientoIds,
    });
  }
}
