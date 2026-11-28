import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from '@tesoreria/shared-api';
import { Observable } from 'rxjs';
import {
  GeneracionClaseOpcion,
  GeneracionEmisionRequest,
  GeneracionFacultadOpcion,
  GeneracionFiltro,
  GeneracionJob,
  GeneracionJobDetalle,
  GeneracionLectivoOpcion,
  GeneracionPadronItem,
  GeneracionSedeOpcion,
} from '../models/generacion.models';

/**
 * Cliente de la generación masiva de borradores y de la emisión previa al envío.
 */
@Injectable({ providedIn: 'root' })
export class GeneracionService {
  private readonly http = inject(HttpClient);
  private readonly coreBase = (
    inject(API_URL, { optional: true }) ?? '/api/tesoreria/core/auth'
  ).replace(/\/auth\/?$/, '');
  private readonly generacion = `${this.coreBase}/emision/chequera/generacion`;

  lectivos(): Observable<GeneracionLectivoOpcion[]> {
    return this.http.get<GeneracionLectivoOpcion[]>(`${this.coreBase}/lectivo/reverse`);
  }

  sedes(): Observable<GeneracionSedeOpcion[]> {
    return this.http.get<GeneracionSedeOpcion[]>(`${this.coreBase}/geografica/`);
  }

  facultades(): Observable<GeneracionFacultadOpcion[]> {
    return this.http.get<GeneracionFacultadOpcion[]>(`${this.coreBase}/facultad/facultades`);
  }

  clases(): Observable<GeneracionClaseOpcion[]> {
    return this.http.get<GeneracionClaseOpcion[]>(`${this.coreBase}/clasechequera/`);
  }

  preview(filtro: GeneracionFiltro): Observable<GeneracionPadronItem[]> {
    return this.http.post<GeneracionPadronItem[]>(`${this.generacion}/preview`, filtro);
  }

  iniciarBorradores(filtro: GeneracionFiltro): Observable<GeneracionJob> {
    return this.http.post<GeneracionJob>(`${this.generacion}/borradores`, filtro);
  }

  iniciarEmision(jobId: number, request: GeneracionEmisionRequest): Observable<GeneracionJob> {
    return this.http.post<GeneracionJob>(`${this.generacion}/job/${jobId}/emision`, request);
  }

  iniciarEmisionDirecta(filtro: GeneracionFiltro): Observable<GeneracionJob> {
    return this.http.post<GeneracionJob>(`${this.generacion}/emision`, filtro);
  }

  job(jobId: number): Observable<GeneracionJobDetalle> {
    return this.http.get<GeneracionJobDetalle>(`${this.generacion}/job/${jobId}`);
  }

  cancelar(jobId: number): Observable<GeneracionJob> {
    return this.http.post<GeneracionJob>(`${this.generacion}/job/${jobId}/cancelar`, {});
  }
}
