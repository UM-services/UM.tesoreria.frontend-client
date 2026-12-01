import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  ContratoEnvioResumen,
  ContratoExcluido,
  ContratoFactura,
  ContratoFacturaNueva,
  PersonaBeneficiario,
} from '../models/contratados.models';
import { coreBase } from './api.tokens';

/** Facturas de contrato, exclusiones, delegación de beneficiario y envíos. */
@Injectable({ providedIn: 'root' })
export class FacturaService {
  private readonly http = inject(HttpClient);
  private readonly base = coreBase();

  porContrato(contratoId: number): Observable<ContratoFactura[]> {
    return this.http.get<ContratoFactura[]>(`${this.base}/contratofactura/contrato/${contratoId}`);
  }

  /** Alta vinculando los períodos seleccionados (marca temporal). */
  agregar(factura: ContratoFacturaNueva): Observable<boolean> {
    return this.http.post<boolean>(`${this.base}/contratotool/addfactura`, factura);
  }

  /** Anula una factura ya acreditada: vuelve a pendiente y limpia acreditación/envío. */
  anular(factura: ContratoFactura): Observable<ContratoFactura> {
    return this.actualizar({ ...factura, pendiente: 1, acreditacion: null, envio: 0 });
  }

  /** Actualización genérica (anulación, exclusión/desexclusión). */
  actualizar(factura: ContratoFactura): Observable<ContratoFactura> {
    return this.http.put<ContratoFactura>(
      `${this.base}/contratofactura/${factura.contratofacturaId}`,
      factura,
    );
  }

  eliminar(contratofacturaId: number): Observable<boolean> {
    return this.http.delete<boolean>(`${this.base}/contratotool/deletefactura/${contratofacturaId}`);
  }

  pendientes(facultadId: number, geograficaId: number): Observable<ContratoFactura[]> {
    return this.http.get<ContratoFactura[]>(
      `${this.base}/contratofactura/pendientefacultad/${facultadId}/${geograficaId}`,
    );
  }

  pendientesPersona(personaId: string, documentoId: number): Observable<ContratoFactura[]> {
    return this.http.get<ContratoFactura[]>(
      `${this.base}/contratofactura/pendientepersona/${personaId}/${documentoId}`,
    );
  }

  excluidasPersona(personaId: string, documentoId: number): Observable<ContratoFactura[]> {
    return this.http.get<ContratoFactura[]>(
      `${this.base}/contratofactura/excluidopersona/${personaId}/${documentoId}`,
    );
  }

  excluidos(): Observable<ContratoExcluido[]> {
    return this.http.get<ContratoExcluido[]>(`${this.base}/contratoexcluido/`);
  }

  envios(desde: string, hasta: string): Observable<ContratoEnvioResumen[]> {
    return this.http.get<ContratoEnvioResumen[]>(
      `${this.base}/contratofactura/envios/${desde}/${hasta}`,
    );
  }

  beneficiario(personaUniqueId: number): Observable<PersonaBeneficiario> {
    return this.http.get<PersonaBeneficiario>(
      `${this.base}/personaBeneficiario/${personaUniqueId}`,
    );
  }

  /** Alta si no tiene id, modificación si ya existe (legacy `clsREPPersonaBeneficiario.save`). */
  guardarBeneficiario(beneficiario: PersonaBeneficiario): Observable<PersonaBeneficiario> {
    if (beneficiario.personaBeneficiarioId) {
      return this.http.put<PersonaBeneficiario>(
        `${this.base}/personaBeneficiario/${beneficiario.personaBeneficiarioId}`,
        beneficiario,
      );
    }
    return this.http.post<PersonaBeneficiario>(
      `${this.base}/personaBeneficiario/`,
      beneficiario,
    );
  }

  eliminarBeneficiario(personaUniqueId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/personaBeneficiario/${personaUniqueId}`);
  }
}
