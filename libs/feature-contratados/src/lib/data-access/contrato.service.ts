import { HttpClient, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import {
  AjusteResultado,
  Contrato,
  ContratoEditable,
  ContratoPeriodo,
} from '../models/contratados.models';
import { coreBase } from './api.tokens';
import { descargar, nombreDesdeCabecera } from './descarga';

/**
 * Contratos de personal contratado. Los comandos usan el facade `contratotool`, que es el
 * que orquesta períodos y valores calculados (letras, totales, primer vencimiento); las
 * lecturas usan los endpoints del slice.
 */
@Injectable({ providedIn: 'root' })
export class ContratoService {
  private readonly http = inject(HttpClient);
  private readonly base = coreBase();

  porPersona(personaId: string, documentoId: number): Observable<Contrato[]> {
    return this.http.get<Contrato[]>(`${this.base}/contrato/persona/${personaId}/${documentoId}`);
  }

  porId(contratoId: number): Observable<Contrato> {
    return this.http.get<Contrato>(`${this.base}/contrato/${contratoId}`);
  }

  /** Alta o edición: el backend calcula letras, totales y períodos (legacy `savecontrato`). */
  guardar(contrato: ContratoEditable): Observable<boolean> {
    return this.http.post<boolean>(`${this.base}/contratotool/savecontrato`, contrato);
  }

  eliminar(contratoId: number): Observable<boolean> {
    return this.http.delete<boolean>(`${this.base}/contratotool/deletecontrato/${contratoId}`);
  }

  periodos(contratoId: number): Observable<ContratoPeriodo[]> {
    return this.http.get<ContratoPeriodo[]>(`${this.base}/contratoperiodo/contrato/${contratoId}`);
  }

  actualizarPeriodo(periodo: ContratoPeriodo): Observable<ContratoPeriodo> {
    return this.http.put<ContratoPeriodo>(
      `${this.base}/contratoperiodo/${periodo.contratoPeriodoId}`,
      periodo,
    );
  }

  resetMarcaTemporal(contratoId: number): Observable<boolean> {
    return this.http.get<boolean>(
      `${this.base}/contratotool/reset/marca/temporal/${contratoId}`,
    );
  }

  previewAjuste(referencia: string, porcentaje: number): Observable<AjusteResultado> {
    return this.http.post<AjusteResultado>(`${this.base}/contratotool/ajuste/preview`, {
      referencia,
      porcentaje,
    });
  }

  aplicarAjuste(referencia: string, porcentaje: number): Observable<AjusteResultado> {
    return this.http.post<AjusteResultado>(`${this.base}/contratotool/ajuste`, {
      referencia,
      porcentaje,
    });
  }

  /** Planilla de alta de beneficiarios («Generar Río»). */
  generarRio(referencia: string): Observable<void> {
    return this.http
      .get(`${this.base}/contratotool/rio/${encodeURIComponent(referencia)}`, {
        observe: 'response',
        responseType: 'blob',
      })
      .pipe(map((respuesta) => this.guardarArchivo(respuesta, 'beneficiarios-rio.xlsx')));
  }

  /** Planilla mensual de contratados (XLSX del core). */
  planilla(anho: number, mes: number): Observable<void> {
    return this.http
      .get(`${this.base}/sheet/generateContratados/${anho}/${mes}`, {
        observe: 'response',
        responseType: 'blob',
      })
      .pipe(map((respuesta) => this.guardarArchivo(respuesta, `contratados-${anho}-${mes}.xlsx`)));
  }

  private guardarArchivo(respuesta: HttpResponse<Blob>, porDefecto: string): void {
    if (respuesta.body) {
      const nombre = nombreDesdeCabecera(respuesta.headers.get('Content-Disposition'), porDefecto);
      descargar(respuesta.body, nombre);
    }
  }
}
