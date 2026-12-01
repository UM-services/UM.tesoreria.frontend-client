import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_URL } from '@tesoreria/shared-api';
import { beforeEach, describe, expect, it } from 'vitest';
import { ContratoService } from './contrato.service';

describe('ContratoService', () => {
  let service: ContratoService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: '/api/tesoreria/core/auth' },
      ],
    });
    service = TestBed.inject(ContratoService);
    http = TestBed.inject(HttpTestingController);
  });

  it('lista los contratos de una persona', () => {
    service.porPersona('100', 1).subscribe();

    const request = http.expectOne('/api/tesoreria/core/contrato/persona/100/1');
    expect(request.request.method).toBe('GET');
    request.flush([]);
  });

  it('guarda por el facade de comandos (calcula letras y períodos)', () => {
    service
      .guardar({
        personaId: '100',
        documentoId: 1,
        desde: '2026-12-01T00:00:00Z',
        hasta: '2027-02-01T00:00:00Z',
        facultadId: 1,
        geograficaId: 2,
        planId: null,
        materiaId: null,
        cargoMateriaId: null,
        primerVencimiento: null,
        cargo: 'Cargo',
        montoFijo: 1000,
        canonMensual: 1000,
        canonMensualSinAjuste: 1000,
        canonMensualLetras: '',
        canonTotal: 0,
        canonTotalLetras: '',
        meses: 3,
        mesesLetras: '',
        ajuste: 0,
      })
      .subscribe();

    const request = http.expectOne('/api/tesoreria/core/contratotool/savecontrato');
    expect(request.request.method).toBe('POST');
    expect(request.request.body.canonMensualSinAjuste).toBe(1000);
    request.flush(true);
  });

  it('previsualiza el ajuste con la fecha y el porcentaje en el body', () => {
    service.previewAjuste('2026-12-01T00:00:00Z', 10).subscribe();

    const request = http.expectOne('/api/tesoreria/core/contratotool/ajuste/preview');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      referencia: '2026-12-01T00:00:00Z',
      porcentaje: 10,
    });
    request.flush({ cantidad: 0, items: [], totalAntes: 0, totalDespues: 0 });
  });

  it('descarga la planilla mensual en XLSX', () => {
    service.planilla(2026, 12).subscribe();

    const request = http.expectOne('/api/tesoreria/core/sheet/generateContratados/2026/12');
    expect(request.request.method).toBe('GET');
    expect(request.request.responseType).toBe('blob');
    request.flush(new Blob());
  });
});
