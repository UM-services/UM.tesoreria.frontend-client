import { HttpClient, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { AcreditacionPreview } from '../models/contratados.models';
import { coreBase } from './api.tokens';
import { descargar, nombreDesdeCabecera } from './descarga';

/**
 * Archivo Santander de contratados (legacy `frmGenSantander`). Se trabaja en dos pasos:
 * preview (no modifica datos) y generación (descarga y marca las facturas); la anulación
 * restituye pendiente, acreditación y envío.
 */
@Injectable({ providedIn: 'root' })
export class EnvioSantanderService {
  private readonly http = inject(HttpClient);
  private readonly base = coreBase();

  previsualizar(
    fecha: string,
    envio: number,
    anho: number,
    mes: number,
  ): Observable<AcreditacionPreview> {
    return this.http.get<AcreditacionPreview>(
      `${this.base}/contratotool/acreditacion/preview/${fecha}/${envio}/${anho}/${mes}`,
    );
  }

  generar(fecha: string, envio: number, anho: number, mes: number): Observable<void> {
    return this.http
      .post(
        `${this.base}/contratotool/acreditacion/generar/${fecha}/${envio}/${anho}/${mes}`,
        null,
        { observe: 'response', responseType: 'blob' },
      )
      .pipe(
        map((respuesta: HttpResponse<Blob>) => {
          if (respuesta.body) {
            const nombre = nombreDesdeCabecera(
              respuesta.headers.get('Content-Disposition'),
              `santander-contratados-${fecha}-${envio}.txt`,
            );
            descargar(respuesta.body, nombre);
          }
        }),
      );
  }

  anular(fecha: string, envio: number): Observable<boolean> {
    return this.http.delete<boolean>(
      `${this.base}/contratotool/acreditacion/${fecha}/${envio}`,
    );
  }
}
