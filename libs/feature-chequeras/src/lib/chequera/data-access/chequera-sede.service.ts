import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from '@tesoreria/shared-api';
import { Observable, map } from 'rxjs';
import { ChequeraPago, ChequeraSerie } from '../../cobranzas/models/chequera-consulta.models';
import {
  ChequeraReemplazada,
  FacultadOpcion,
  HabilitacionDeudor,
  LectivoOpcion,
  ReemplazoChequeraRequest,
  SedeOpcion,
  SolicitudHabilitacionDeudor,
  TipoChequeraOpcion,
} from '../models/chequera-sede.models';

/**
 * Cliente de las pantallas de Chequera de la app Sede: catálogos, búsqueda por
 * persona/número, pagos y operaciones de eliminación/desasignación.
 */
@Injectable({ providedIn: 'root' })
export class ChequeraSedeService {
  private readonly http = inject(HttpClient);
  /** Base del core: el `API_URL` de la app (`.../core/auth`) sin el sufijo `/auth`. */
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

  tiposChequera(facultadId: number, geograficaId: number): Observable<TipoChequeraOpcion[]> {
    return this.lista<TipoChequeraOpcion>(
      `${this.coreBase}/tipochequera/facultad/${facultadId}/geografica/${geograficaId}`,
    );
  }

  tiposChequeraTodos(): Observable<TipoChequeraOpcion[]> {
    return this.lista<TipoChequeraOpcion>(`${this.coreBase}/tipochequera/`);
  }

  seriesPorPersona(personaId: number | string, documentoId: number): Observable<ChequeraSerie[]> {
    return this.lista<ChequeraSerie>(
      `${this.coreBase}/chequeraSerie/personaextended/${personaId}/${documentoId}`,
    );
  }

  seriesPorNumero(facultadId: number, chequeraSerieId: number): Observable<ChequeraSerie[]> {
    return this.lista<ChequeraSerie>(
      `${this.coreBase}/chequeraSerie/bynumber/${facultadId}/${chequeraSerieId}`,
    );
  }

  /**
   * Habilitación manual (`tesestado`) de la persona de la chequera. La deuda
   * actual la calcula el core sobre la chequera seleccionada.
   */
  habilitacionDeudor(serie: ChequeraSerie): Observable<HabilitacionDeudor> {
    return this.http.get<HabilitacionDeudor>(
      `${this.coreBase}/chequera/estado/${serie.facultadId}/${serie.tipoChequeraId}/${serie.chequeraSerieId}/habilitacionDeudor`,
    );
  }

  guardarHabilitacionDeudor(
    serie: ChequeraSerie,
    solicitud: SolicitudHabilitacionDeudor,
  ): Observable<HabilitacionDeudor> {
    return this.http.put<HabilitacionDeudor>(
      `${this.coreBase}/chequera/estado/${serie.facultadId}/${serie.tipoChequeraId}/${serie.chequeraSerieId}/habilitacionDeudor`,
      solicitud,
    );
  }

  pagos(serie: ChequeraSerie): Observable<ChequeraPago[]> {
    return this.lista<ChequeraPago>(
      `${this.coreBase}/chequeraPago/chequera/${serie.facultadId}/${serie.tipoChequeraId}/${serie.chequeraSerieId}`,
    );
  }

  reemplazadas(
    personaId: number | string,
    documentoId: number,
    lectivoId: number,
  ): Observable<ChequeraReemplazada[]> {
    return this.lista<ChequeraReemplazada>(
      `${this.coreBase}/chequera/reemplazo/reemplazadas/${personaId}/${documentoId}/${lectivoId}`,
    );
  }

  reemplazar(request: ReemplazoChequeraRequest): Observable<void> {
    return this.http.post<void>(`${this.coreBase}/chequera/reemplazo`, request);
  }

  deshacerReemplazo(chequeraReemplazoId: number): Observable<void> {
    return this.http.post<void>(
      `${this.coreBase}/chequera/reemplazo/deshacer/${chequeraReemplazoId}`,
      {},
    );
  }

  eliminar(serie: ChequeraSerie): Observable<void> {
    return this.http.delete<void>(
      `${this.coreBase}/chequera/eliminar/${serie.facultadId}/${serie.tipoChequeraId}/${serie.chequeraSerieId}`,
    );
  }

  desasignar(serie: ChequeraSerie): Observable<void> {
    return this.http.post<void>(
      `${this.coreBase}/chequera/desasignar/${serie.facultadId}/${serie.tipoChequeraId}/${serie.chequeraSerieId}`,
      {},
    );
  }

  descargarEstadoPdf(serie: ChequeraSerie): Observable<Blob> {
    return this.http.get(
      `${this.reportBase}/chequeras/estado/facultad/${serie.facultadId}/tipoChequera/${serie.tipoChequeraId}/chequeraSerie/${serie.chequeraSerieId}/alternativa/${serie.alternativaId}`,
      { responseType: 'blob' },
    );
  }

  private lista<T>(url: string): Observable<T[]> {
    return this.http
      .get<T[] | { content?: T[] }>(url)
      .pipe(map((data) => (Array.isArray(data) ? data : (data?.content ?? []))));
  }
}
