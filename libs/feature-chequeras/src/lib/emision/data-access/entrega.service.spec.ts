import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_URL } from '@tesoreria/shared-api';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ResultadoEmision } from '../models/emision.models';
import { EntregaService } from './entrega.service';

describe('EntregaService', () => {
  let service: EntregaService;
  let http: HttpTestingController;

  const resultado: ResultadoEmision = {
    chequeraId: 331541,
    facultadId: 15,
    tipoChequeraId: 400,
    chequeraSerieId: 1567,
    alternativaId: 1,
    numeroNuevo: true,
    estabaPagada: false,
    borradorEstado: 'EMITIDA',
    auditoriaId: 'aud-1',
    avisos: [],
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: '/api/tesoreria/core/auth' },
      ],
    });
    service = TestBed.inject(EntregaService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('envía el correo por el core (ledger) y no directo al sender', () => {
    service.enviarCorreo(resultado, true, false).subscribe();

    const request = http.expectOne('/api/tesoreria/core/envio/chequera/reenvio');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      chequeraId: 331541,
      copiaInformes: true,
      codigoBarras: false,
    });
    request.flush({ solicitudId: 'sol-1', chequeraId: 331541, estado: 'PENDIENTE', intentos: 0 });
  });

  it('descarga el PDF desde el sender, que no pasa por el ledger', () => {
    service.descargarPdf(resultado, true).subscribe();

    const request = http.expectOne(
      '/api/tesoreria/sender/chequera/generatePdf/bulk/15/400/1567/1/1',
    );
    expect(request.request.method).toBe('GET');
    request.flush(new Blob());
  });
});
