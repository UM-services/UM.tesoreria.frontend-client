import { HttpClient, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from '@tesoreria/shared-api';
import { Observable } from 'rxjs';
import {
  CuotaActualizarRequest,
  CuotaDetalle,
  InconsistenciaGeneracion,
  PreviewGeneracion,
  RecalcularBarrasLoteResponse,
  ResultadoOperacionDebito,
  SolicitudGeneracion,
} from '../models/generacion.models';

/**
 * Cliente de la generación de archivos de cobranzas. Todo el armado del layout, la selección de
 * deuda y los efectos sobre los débitos ocurren en el backend.
 */
@Injectable({ providedIn: 'root' })
export class GeneracionService {
  private readonly http = inject(HttpClient);
  private readonly base = (
    inject(API_URL, { optional: true }) ?? '/api/tesoreria/core/auth'
  ).replace(/\/auth\/?$/, '');

  preview(canal: string, solicitud: SolicitudGeneracion): Observable<PreviewGeneracion> {
    return this.http.post<PreviewGeneracion>(
      `${this.base}/cobranza/generacion/${canal}/preview`,
      solicitud,
    );
  }

  /**
   * Inconsistencias de un período bajo el modelo enriquecido (código de barras, importes y
   * vencimientos), independiente del canal.
   */
  inconsistencias(desde: string, hasta: string): Observable<InconsistenciaGeneracion[]> {
    const desdeIso = desde.includes('T') ? desde : `${desde}T00:00:00Z`;
    const hastaIso = hasta.includes('T') ? hasta : `${hasta}T23:59:59Z`;
    return this.http.get<InconsistenciaGeneracion[]>(
      `${this.base}/cobranza/generacion/inconsistencias/${desdeIso}/${hastaIso}`,
    );
  }

  /** Cuota completa para editar importes/vencimientos desde una inconsistencia. */
  obtenerCuota(chequeraCuotaId: number): Observable<CuotaDetalle> {
    return this.http.get<CuotaDetalle>(`${this.base}/chequeraCuota/${chequeraCuotaId}`);
  }

  /** Guarda importes/vencimientos; el backend recalcula el código de barras. */
  actualizarCuota(
    chequeraCuotaId: number,
    request: CuotaActualizarRequest,
  ): Observable<CuotaDetalle> {
    return this.http.put<CuotaDetalle>(
      `${this.base}/chequeraCuota/${chequeraCuotaId}`,
      request,
    );
  }

  /** Recalcula el código de barras desde los datos actuales, sin tocarlos. */
  recalcularBarras(chequeraCuotaId: number): Observable<CuotaDetalle> {
    return this.http.post<CuotaDetalle>(
      `${this.base}/chequeraCuota/${chequeraCuotaId}/recalcular-barras`,
      {},
    );
  }

  /** Recalcula en lote sólo las cuotas indicadas (las inconsistentes de un período). */
  recalcularBarrasLote(chequeraCuotaIds: number[]): Observable<RecalcularBarrasLoteResponse> {
    return this.http.post<RecalcularBarrasLoteResponse>(
      `${this.base}/chequeraCuota/recalcular-barras/lote`,
      { chequeraCuotaIds },
    );
  }

  generar(
    canal: string,
    solicitud: SolicitudGeneracion,
  ): Observable<HttpResponse<Blob>> {
    return this.http.post(`${this.base}/cobranza/generacion/${canal}`, solicitud, {
      observe: 'response',
      responseType: 'blob',
    });
  }

  anular(
    canal: string,
    fechaEnvio: string,
    soloSantander: boolean,
    soloOtrosBancos: boolean,
  ): Observable<ResultadoOperacionDebito> {
    return this.http.post<ResultadoOperacionDebito>(
      `${this.base}/cobranza/generacion/${canal}/anulacion`,
      { fechaEnvio, soloSantander, soloOtrosBancos },
    );
  }

  reprogramar(
    desde: string,
    hasta: string,
    soloSantander: boolean,
    soloOtrosBancos: boolean,
    fechaVencimiento: string,
  ): Observable<ResultadoOperacionDebito> {
    return this.http.post<ResultadoOperacionDebito>(
      `${this.base}/cobranza/generacion/debito-directo/reprogramacion`,
      { desde, hasta, soloSantander, soloOtrosBancos, fechaVencimiento },
    );
  }
}
