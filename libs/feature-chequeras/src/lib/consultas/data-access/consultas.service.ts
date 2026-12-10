import { HttpClient, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from '@tesoreria/shared-api';
import { Observable, map } from 'rxjs';
import {
  ConsultaReporte,
  DeudorChequera,
  FacultadOpcion,
  LectivoOpcion,
  SedeOpcion,
  TipoChequeraSedeOpcion,
} from '../models/consultas.models';

/**
 * Cliente de las consultas de chequeras de la app Sede. Las planillas las genera
 * core (chequeras emitidas) o report (registro de pagos); los deudores salen de
 * un endpoint de detalle del core.
 */
@Injectable({ providedIn: 'root' })
export class ConsultasService {
  private readonly http = inject(HttpClient);
  private readonly coreBase = (
    inject(API_URL, { optional: true }) ?? '/api/tesoreria/core/auth'
  ).replace(/\/auth\/?$/, '');
  private readonly reportBase = `${this.coreBase.replace(/\/core$/, '')}/report`;

  facultades(): Observable<FacultadOpcion[]> {
    return this.lista<FacultadOpcion>(`${this.coreBase}/facultad/`);
  }

  sedes(): Observable<SedeOpcion[]> {
    return this.lista<SedeOpcion>(`${this.coreBase}/geografica/`);
  }

  lectivos(): Observable<LectivoOpcion[]> {
    return this.lista<LectivoOpcion>(`${this.coreBase}/lectivo/reverse`);
  }

  tiposChequeraSede(
    lectivoId: number,
    facultadId: number,
    geograficaId: number,
  ): Observable<TipoChequeraSedeOpcion[]> {
    return this.lista<TipoChequeraSedeOpcion>(
      `${this.coreBase}/tipochequerasede/lectivo/${lectivoId}/${facultadId}/${geograficaId}/SCheque`,
    );
  }

  descargarEmitidas(
    facultadId: number,
    lectivoId: number,
    soloDeudores: boolean,
    tipoChequeraIds: number[],
  ): Observable<HttpResponse<Blob>> {
    return this.http.post(
      `${this.coreBase}/sheet/generatedeuda/${facultadId}/${lectivoId}/${soloDeudores}`,
      tipoChequeraIds,
      { observe: 'response', responseType: 'blob' },
    );
  }

  descargarPagos(
    facultadId: number,
    tipoChequeraId: number,
    lectivoId: number,
    geograficaId: number,
  ): Observable<HttpResponse<Blob>> {
    return this.http.get(
      `${this.reportBase}/chequeras/planilla/pagos/facultad/${facultadId}/tipoChequera/${tipoChequeraId}/lectivo/${lectivoId}/geografica/${geograficaId}`,
      { observe: 'response', responseType: 'blob' },
    );
  }

  deudores(
    facultadId: number,
    lectivoId: number,
    geograficaId: number,
    cuotas: number,
    tipoChequeraId: number,
  ): Observable<DeudorChequera[]> {
    return this.lista<DeudorChequera>(
      `${this.coreBase}/persona/deudores/detalle/${facultadId}/${lectivoId}/${geograficaId}/${cuotas}/tipo/${tipoChequeraId}`,
    );
  }

  urlMorosidadMensual(
    facultadId: number,
    lectivoId: number,
    anho: number,
    mes: number,
    plazo: number,
  ): string {
    return `${this.coreBase}/consultas/morosidad/mensual/${facultadId}/${lectivoId}/${anho}/${mes}/${plazo}`;
  }

  urlMorosidadGlobal(facultadId: number, lectivoId: number, plazo: number): string {
    return `${this.coreBase}/consultas/morosidad/global/${facultadId}/${lectivoId}/${plazo}`;
  }

  urlChequerasCarrera(lectivoId: number, geograficaId: number): string {
    return `${this.coreBase}/consultas/chequeras/carrera/${lectivoId}/${geograficaId}`;
  }

  urlBajasCarrera(lectivoId: number, geograficaId: number): string {
    return `${this.coreBase}/consultas/chequeras/bajas-carrera/${lectivoId}/${geograficaId}`;
  }

  urlChequerasCurso(lectivoId: number): string {
    return `${this.coreBase}/consultas/chequeras/curso/${lectivoId}`;
  }

  urlDeudoresPeriodo(
    anho: number,
    mes: number,
    geograficaId: number,
    detalle: boolean,
  ): string {
    return `${this.coreBase}/consultas/deudores/periodo/${anho}/${mes}/${geograficaId}/${detalle}`;
  }

  descargarConsolidadoEmisionXlsx(
    anho: number,
    mes: number,
    plazo: number,
  ): Observable<HttpResponse<Blob>> {
    return this.descargarConsolidado(anho, mes, plazo, 'xlsx');
  }

  descargarConsolidadoEmisionPdf(
    anho: number,
    mes: number,
    plazo: number,
  ): Observable<HttpResponse<Blob>> {
    return this.descargarConsolidado(anho, mes, plazo, 'pdf');
  }

  private descargarConsolidado(
    anho: number,
    mes: number,
    plazo: number,
    formato: 'xlsx' | 'pdf',
  ): Observable<HttpResponse<Blob>> {
    return this.http.get(
      `${this.reportBase}/chequeras/consolidado/${anho}/${mes}/${plazo}/${formato}`,
      { observe: 'response', responseType: 'blob' },
    );
  }

  consultar<T>(url: string): Observable<T> {
    return this.http.get<T>(url);
  }

  descargar(url: string): Observable<HttpResponse<Blob>> {
    return this.http.get(`${url}/xlsx`, { observe: 'response', responseType: 'blob' });
  }

  private lista<T>(url: string): Observable<T[]> {
    return this.http
      .get<T[] | { content?: T[] }>(url)
      .pipe(map((data) => (Array.isArray(data) ? data : (data?.content ?? []))));
  }
}
