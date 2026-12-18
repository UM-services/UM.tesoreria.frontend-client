import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, Observable, of, throwError } from 'rxjs';
import { API_URL } from '@tesoreria/shared-api';

/** Coeficiente del ajuste por inflación de un mes (uno por año y mes). */
export interface CoeficienteInflacion {
  coeficienteinflacionId: number;
  anho: number;
  mes: number;
  coeficiente: number;
}

/**
 * Acceso a `/coeficienteInflacion` del core. Las reglas (año de cuatro dígitos, mes de 1 a 12,
 * coeficiente mayor a 0) las aplica el core y responde su mensaje.
 */
@Injectable({ providedIn: 'root' })
export class CoeficienteInflacionService {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_URL).replace(/\/auth\/?$/, '')}/coeficienteInflacion`;

  /** Coeficiente del mes, o `null` si todavía no se cargó (el core responde 404). */
  obtener(anho: number, mes: number): Observable<CoeficienteInflacion | null> {
    return this.http.get<CoeficienteInflacion>(`${this.url}/${anho}/${mes}`).pipe(
      catchError((err: unknown) =>
        err instanceof HttpErrorResponse && err.status === 404 ? of(null) : throwError(() => err),
      ),
    );
  }

  /** Crea el coeficiente del mes o actualiza el existente. */
  guardar(anho: number, mes: number, coeficiente: number): Observable<CoeficienteInflacion> {
    return this.http.put<CoeficienteInflacion>(`${this.url}/${anho}/${mes}`, { coeficiente });
  }
}