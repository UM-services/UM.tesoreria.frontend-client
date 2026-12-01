import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Comprobante, Facultad, Sede } from '../models/contratados.models';
import { coreBase } from './api.tokens';

/** Catálogos del módulo: facultades, sedes y comprobantes de factura (tipo transacción 3). */
@Injectable({ providedIn: 'root' })
export class CatalogosService {
  private readonly http = inject(HttpClient);
  private readonly base = coreBase();

  facultades(): Observable<Facultad[]> {
    return this.http.get<Facultad[]>(`${this.base}/facultad/`);
  }

  sedes(): Observable<Sede[]> {
    return this.http.get<Sede[]>(`${this.base}/geografica/`);
  }

  /** Comprobantes de factura que no son orden de pago (legacy `fillComboFacturasTipo(3, 2)`). */
  comprobantesFactura(): Observable<Comprobante[]> {
    return this.http.get<Comprobante[]>(`${this.base}/comprobante/tipoTransaccion/3`);
  }
}
