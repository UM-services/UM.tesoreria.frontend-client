import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from '@tesoreria/shared-api';
import { Observable } from 'rxjs';
import {
  BandejaEnvioFiltro,
  BandejaEnvioPagina,
  BandejaEnvioResumen,
  BandejaEnvioResumenFiltro,
} from '../models/bandeja.models';

/**
 * Cliente de la bandeja de control de envíos.
 *
 * Ambos endpoints son de sólo lectura y usan `POST` porque el filtro es compuesto (lectivo,
 * facultad, sede, estado, texto y paginación). La sede efectiva la acota el core según el usuario.
 */
@Injectable({ providedIn: 'root' })
export class BandejaEnvioService {
  private readonly http = inject(HttpClient);
  private readonly coreBase = (
    inject(API_URL, { optional: true }) ?? '/api/tesoreria/core/auth'
  ).replace(/\/auth\/?$/, '');
  private readonly bandeja = `${this.coreBase}/envio/chequera/bandeja`;

  resumen(filtro: BandejaEnvioResumenFiltro): Observable<BandejaEnvioResumen[]> {
    return this.http.post<BandejaEnvioResumen[]>(`${this.bandeja}/resumen`, filtro);
  }

  items(filtro: BandejaEnvioFiltro): Observable<BandejaEnvioPagina> {
    return this.http.post<BandejaEnvioPagina>(`${this.bandeja}/items`, filtro);
  }
}
