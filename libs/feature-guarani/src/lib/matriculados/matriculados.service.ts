import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { API_URL } from '@tesoreria/shared-api';
import { Observable } from 'rxjs';
import {
  ArancelAlumnoCalculo,
  ArancelLoteRequest,
  Lectivo,
  MatriculadosRequest,
  MatriculadosResponse,
  PropuestaResponsableAcademica,
  PropuestaTipo,
  ResponsableAcademica,
  UbicacionGuarani,
  GuaraniUbicacion,
} from './matriculados.models';

@Injectable({ providedIn: 'root' })
export class MatriculadosService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_URL);
  private readonly baseUrl = `${this.apiUrl.replace(/\/core\/auth\/?$/, '')}/guarani`;
  private readonly coreBaseUrl = this.apiUrl.replace(/\/auth\/?$/, '');

  getFacultades(): Observable<ResponsableAcademica[]> {
    return this.http.get<ResponsableAcademica[]>(`${this.baseUrl}/responsableAcademica/`);
  }

  getSedes(): Observable<UbicacionGuarani[]> {
    return this.http.get<UbicacionGuarani[]>(`${this.baseUrl}/ubicacion/tipo/3`);
  }

  getGuaraniUbicaciones(): Observable<GuaraniUbicacion[]> {
    return this.http.get<GuaraniUbicacion[]>(`${this.coreBaseUrl}/guaraniUbicacion`);
  }

  getPropuestaTipos(): Observable<PropuestaTipo[]> {
    return this.http.get<PropuestaTipo[]>(`${this.baseUrl}/propuestaTipo/`);
  }

  getLectivos(): Observable<Lectivo[]> {
    return this.http.get<Lectivo[]>(`${this.baseUrl}/matriculados/lectivos`);
  }

  getCarreras(responsableAcademicaId: number): Observable<PropuestaResponsableAcademica[]> {
    return this.http.get<PropuestaResponsableAcademica[]>(
      `${this.baseUrl}/propuestaResponsableAcademica/responsableAcademica/${responsableAcademicaId}`,
    );
  }

  search(request: MatriculadosRequest): Observable<MatriculadosResponse> {
    return this.http.post<MatriculadosResponse>(`${this.baseUrl}/matriculados/search`, request);
  }

  calcularArancelLote(request: ArancelLoteRequest): Observable<ArancelAlumnoCalculo[]> {
    return this.http.post<ArancelAlumnoCalculo[]>(`${this.coreBaseUrl}/arancel/calculo/lote`, request);
  }
}
