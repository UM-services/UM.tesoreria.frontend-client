import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from '@tesoreria/shared-api';
import { Observable } from 'rxjs';
import { Proceso, ProcesoDetalle, ProcesoRequest } from '../models/procesos.models';

/**
 * Cliente del proceso encadenado «emitir borradores y enviar». El core coordina los tres jobs
 * hijos (emisión, débitos y mailing); el front sólo crea el lote y consulta el avance.
 */
@Injectable({ providedIn: 'root' })
export class ProcesosService {
  private readonly http = inject(HttpClient);
  private readonly coreBase = (
    inject(API_URL, { optional: true }) ?? '/api/tesoreria/core/auth'
  ).replace(/\/auth\/?$/, '');
  private readonly base = `${this.coreBase}/proceso/chequera`;

  iniciar(request: ProcesoRequest): Observable<Proceso[]> {
    return this.http.post<Proceso[]>(`${this.base}/procesos`, request);
  }

  detalle(procesoId: number): Observable<ProcesoDetalle> {
    return this.http.get<ProcesoDetalle>(`${this.base}/procesos/${procesoId}`);
  }

  pendientes(): Observable<Proceso[]> {
    return this.http.get<Proceso[]>(`${this.base}/procesos/pendientes`);
  }

  historial(lectivoId: number): Observable<Proceso[]> {
    return this.http.get<Proceso[]>(`${this.base}/procesos/lectivo/${lectivoId}`);
  }

  cancelar(procesoId: number): Observable<Proceso> {
    return this.http.post<Proceso>(`${this.base}/procesos/${procesoId}/cancelar`, {});
  }

  reanudar(procesoId: number): Observable<Proceso> {
    return this.http.post<Proceso>(`${this.base}/procesos/${procesoId}/reanudar`, {});
  }
}
