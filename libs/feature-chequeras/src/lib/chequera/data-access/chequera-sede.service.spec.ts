import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { ChequeraSerie } from '../../cobranzas/models/chequera-consulta.models';
import { ChequeraSedeService } from './chequera-sede.service';

const serie = {
  chequeraId: 1,
  facultadId: 1,
  tipoChequeraId: 2,
  chequeraSerieId: 100,
  personaId: 1001,
  documentoId: 2,
  lectivoId: 37,
  alternativaId: 1,
  geograficaId: 1,
} as ChequeraSerie;

describe('ChequeraSedeService — habilitación de deudor', () => {
  let service: ChequeraSedeService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ChequeraSedeService);
    http = TestBed.inject(HttpTestingController);
  });

  it('consulta el estado de habilitación de la chequera', () => {
    service.habilitacionDeudor(serie).subscribe();

    const req = http.expectOne(
      '/api/tesoreria/core/chequera/estado/1/2/100/habilitacionDeudor',
    );
    expect(req.request.method).toBe('GET');
    req.flush({ existe: false, deudaActual: 0 });
  });

  it('guarda la habilitación con PUT y el body esperado', () => {
    service
      .guardarHabilitacionDeudor(serie, {
        manual: true,
        fechaTope: '2026-12-31',
        observaciones: 'autorizado',
      })
      .subscribe();

    const req = http.expectOne(
      '/api/tesoreria/core/chequera/estado/1/2/100/habilitacionDeudor',
    );
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({
      manual: true,
      fechaTope: '2026-12-31',
      observaciones: 'autorizado',
    });
    req.flush({ existe: true });
  });
});
