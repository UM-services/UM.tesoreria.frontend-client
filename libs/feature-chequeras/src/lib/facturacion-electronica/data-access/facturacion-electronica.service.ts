import { HttpClient, HttpErrorResponse, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from '@tesoreria/shared-api';
import { Observable, catchError, map, of, throwError } from 'rxjs';
import {
  BackfillAutomaticaRequest,
  BackfillAutomaticaResponse,
  BajaFacturacion,
  ChequeraPagoMercadoPago,
  ChequeraSerieFacturacion,
  DelegacionFacturacionElectronica,
  DelegacionRequest,
  DetalleFacturacionElectronica,
  DomicilioFacturacion,
  DocumentoOpcion,
  EnvioReciboRespuesta,
  LectivoOpcion,
  PaginaTrabajosFacturacion,
  PersonaBusqueda,
  ResultadoProcesamiento,
  ResumenEnvioFacturacion,
  ResumenFacturacionAutomatica,
  TrabajoFacturacion,
  TrabajosAutomaticaRequest,
} from '../models/facturacion-electronica.models';

/**
 * Cliente de Gestión de Facturación Electrónica y Detalle Recibos Emitidos.
 */
@Injectable({ providedIn: 'root' })
export class FacturacionElectronicaService {
  private readonly http = inject(HttpClient);
  private readonly core = (
    inject(API_URL, { optional: true }) ?? '/api/tesoreria/core/auth'
  ).replace(/\/auth\/?$/, '');
  private readonly base = `${this.core}/chequera/facturacionElectronica`;
  private readonly sender = this.core.replace(/\/core$/, '/sender');

  lectivos(): Observable<LectivoOpcion[]> {
    return this.http.get<LectivoOpcion[]>(`${this.core}/lectivo/reverse`);
  }

  documentos(): Observable<DocumentoOpcion[]> {
    return this.http.get<DocumentoOpcion[]>(`${this.core}/documento/`);
  }

  domicilio(personaId: number | string, documentoId: number): Observable<DomicilioFacturacion> {
    return this.http.get<DomicilioFacturacion>(
      `${this.core}/domicilio/unique/${personaId}/${documentoId}`,
    );
  }

  personaPorDocumento(numero: string): Observable<PersonaBusqueda> {
    return this.http
      .get<Omit<PersonaBusqueda, 'personaId'> & { personaId: number | string }>(
        `${this.core}/persona/bypersonaId/${numero}`,
      )
      .pipe(map((persona) => ({ ...persona, personaId: String(persona.personaId) })));
  }

  seriesPorPersonaLectivo(
    personaId: number | string,
    documentoId: number,
    lectivoId: number,
  ): Observable<ChequeraSerieFacturacion[]> {
    return this.http.get<ChequeraSerieFacturacion[]>(
      `${this.core}/chequeraSerie/personaLectivo/${personaId}/${documentoId}/${lectivoId}`,
    );
  }

  seriePorNumero(
    facultadId: number,
    tipoChequeraId: number,
    chequeraSerieId: number,
  ): Observable<ChequeraSerieFacturacion> {
    return this.http.get<ChequeraSerieFacturacion>(
      `${this.core}/chequeraSerie/unique/${facultadId}/${tipoChequeraId}/${chequeraSerieId}`,
    );
  }

  baja(serie: ChequeraSerieFacturacion): Observable<BajaFacturacion | null> {
    return this.http
      .get<BajaFacturacion>(
        `${this.core}/baja/unique/${serie.facultadId}/${serie.tipoChequeraId}/${serie.chequeraSerieId}`,
      )
      .pipe(catchError(() => of(null)));
  }

  pagoPorMercadoPago(idMercadoPago: string): Observable<ChequeraPagoMercadoPago | null> {
    return this.http
      .get<ChequeraPagoMercadoPago>(
        `${this.core}/chequeraPago/search/id/mercado/pago/${encodeURIComponent(idMercadoPago)}`,
      )
      .pipe(
        catchError((error: unknown) =>
          error instanceof HttpErrorResponse && error.status === 404
            ? of(null)
            : throwError(() => error),
        ),
      );
  }

  detalle(serie: ChequeraSerieFacturacion): Observable<DetalleFacturacionElectronica> {
    return this.http.get<DetalleFacturacionElectronica>(
      `${this.base}/${serie.facultadId}/${serie.tipoChequeraId}/${serie.chequeraSerieId}`,
    );
  }

  guardarDelegacion(
    serie: ChequeraSerieFacturacion,
    request: DelegacionRequest,
  ): Observable<DelegacionFacturacionElectronica> {
    return this.http.put<DelegacionFacturacionElectronica>(
      `${this.base}/${serie.facultadId}/${serie.tipoChequeraId}/${serie.chequeraSerieId}/delegacion`,
      request,
    );
  }

  eliminarDelegacion(serie: ChequeraSerieFacturacion): Observable<void> {
    return this.http.delete<void>(
      `${this.base}/${serie.facultadId}/${serie.tipoChequeraId}/${serie.chequeraSerieId}/delegacion`,
    );
  }

  enviarRecibo(facturacionElectronicaId: number): Observable<EnvioReciboRespuesta> {
    return this.http.post<EnvioReciboRespuesta>(
      `${this.base}/envio/${facturacionElectronicaId}/reenviar`,
      {},
    );
  }

  resumenEnvios(): Observable<ResumenEnvioFacturacion> {
    return this.http.get<ResumenEnvioFacturacion>(`${this.base}/envio/resumen`);
  }

  pdfRecibo(facturacionElectronicaId: number): Observable<HttpResponse<Blob>> {
    return this.http.get(`${this.sender}/recibo/pdf/${facturacionElectronicaId}`, {
      observe: 'response',
      responseType: 'blob',
    });
  }

  generarRecibosEmitidos(
    fechaDesde: string,
    fechaHasta: string,
  ): Observable<HttpResponse<Blob>> {
    return this.http.post(
      `${this.base}/recibos-emitidos`,
      { fechaDesde, fechaHasta },
      { observe: 'response', responseType: 'blob' },
    );
  }

  validarEmail(mail: string): Observable<boolean> {
    return this.http.post<boolean>(`${this.core}/tool/mailvalidate`, [mail]);
  }

  estadoAutomatica(): Observable<ResumenFacturacionAutomatica> {
    return this.http.get<ResumenFacturacionAutomatica>(`${this.base}/automatica/estado`);
  }

  trabajosAutomatica(request: TrabajosAutomaticaRequest): Observable<PaginaTrabajosFacturacion> {
    return this.http.post<PaginaTrabajosFacturacion>(`${this.base}/automatica/trabajos`, request);
  }

  procesarAutomatica(limite?: number | null): Observable<ResultadoProcesamiento> {
    return this.http.post<ResultadoProcesamiento>(`${this.base}/automatica/procesar`, {
      limite: limite ?? null,
    });
  }

  reintentarTrabajo(trabajoId: number): Observable<TrabajoFacturacion> {
    return this.http.post<TrabajoFacturacion>(
      `${this.base}/automatica/trabajo/${trabajoId}/reintentar`,
      {},
    );
  }

  reconciliarTrabajo(trabajoId: number): Observable<TrabajoFacturacion> {
    return this.http.post<TrabajoFacturacion>(
      `${this.base}/automatica/trabajo/${trabajoId}/reconciliar`,
      {},
    );
  }

  backfillAutomatica(request: BackfillAutomaticaRequest): Observable<BackfillAutomaticaResponse> {
    return this.http.post<BackfillAutomaticaResponse>(
      `${this.base}/automatica/backfill`,
      request,
    );
  }
}
