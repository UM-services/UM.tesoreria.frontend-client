import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from '@tesoreria/shared-api';
import { Observable, map } from 'rxjs';
import {
  FacultadOpcion,
  LectivoOpcion,
  PendienteChequera,
  SedeOpcion,
} from '../models/pendientes.models';

@Injectable({ providedIn: 'root' })
export class PendientesService {
  private readonly http = inject(HttpClient);
  private readonly coreBase = (
    inject(API_URL, { optional: true }) ?? '/api/tesoreria/core/auth'
  ).replace(/\/auth\/?$/, '');

  facultades(): Observable<FacultadOpcion[]> {
    return this.lista<FacultadOpcion>(`${this.coreBase}/facultad/`);
  }

  sedes(): Observable<SedeOpcion[]> {
    return this.lista<SedeOpcion>(`${this.coreBase}/geografica/`);
  }

  lectivos(): Observable<LectivoOpcion[]> {
    return this.lista<LectivoOpcion>(`${this.coreBase}/lectivo/reverse`);
  }

  grado(
    facultadId: number,
    lectivoId: number,
    geograficaId: number,
    curso: number,
  ): Observable<PendienteChequera[]> {
    return this.lista<PendienteChequera>(
      `${this.coreBase}/persona/pendientes/grado/${facultadId}/${lectivoId}/${geograficaId}/${curso}`,
    );
  }

  preuniversitario(
    facultadId: number,
    lectivoId: number,
    geograficaId: number,
  ): Observable<PendienteChequera[]> {
    return this.lista<PendienteChequera>(
      `${this.coreBase}/persona/pendientes/preuniversitario/${facultadId}/${lectivoId}/${geograficaId}`,
    );
  }

  private lista<T>(url: string): Observable<T[]> {
    return this.http
      .get<T[] | { content?: T[] }>(url)
      .pipe(map((data) => (Array.isArray(data) ? data : (data?.content ?? []))));
  }
}
