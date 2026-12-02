import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from '@tesoreria/shared-api';
import { Observable } from 'rxjs';
import {
  AuditoriaEnvio,
  AuditoriaEnvioFiltro,
  ReenvioChequeraResponse,
} from '../models/auditoria.models';

/**
 * Cliente de la auditoría de envíos.
 *
 * La consulta usa `POST` porque el filtro es compuesto y opcional; el reenvío es una acción
 * explícita que el core publica al mismo circuito de envío. La sede efectiva la acota el core.
 */
@Injectable({ providedIn: 'root' })
export class AuditoriaEnvioService {
  private readonly http = inject(HttpClient);
  private readonly coreBase = (
    inject(API_URL, { optional: true }) ?? '/api/tesoreria/core/auth'
  ).replace(/\/auth\/?$/, '');
  private readonly base = `${this.coreBase}/envio/chequera/auditoria`;

  consultar(filtro: AuditoriaEnvioFiltro): Observable<AuditoriaEnvio[]> {
    return this.http.post<AuditoriaEnvio[]>(this.base, filtro);
  }

  reenviar(chequeraId: number, copiaInformes = false): Observable<ReenvioChequeraResponse> {
    return this.http.post<ReenvioChequeraResponse>(`${this.base}/reenviar`, {
      chequeraId,
      copiaInformes,
    });
  }
}
