import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '@tesoreria/shared-api';
import { AsientoContableResponse } from '../asiento-contable/asiento-contable.service';

/** `resultado` = «Cuentas Resultado»; `bienes-uso` = «Cuentas Bienes Uso» (ruta del core). */
export type VarianteInflacion = 'resultado' | 'bienes-uso';

/**
 * Acceso a `/asientoInflacion` del core. El core calcula y graba en un solo paso, y regenera el
 * asiento si el ejercicio ya lo tenía; las reglas (ejercicio bloqueado, líneas ajenas) son suyas.
 */
@Injectable({ providedIn: 'root' })
export class AsientoInflacionService {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_URL).replace(/\/auth\/?$/, '')}/asientoInflacion`;

  generar(ejercicioId: number, variante: VarianteInflacion): Observable<AsientoContableResponse> {
    return this.http.post<AsientoContableResponse>(`${this.url}/${ejercicioId}/${variante}`, {});
  }
}