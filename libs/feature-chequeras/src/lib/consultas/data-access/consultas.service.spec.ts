import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_URL } from '@tesoreria/shared-api';
import { beforeEach, describe, expect, it } from 'vitest';
import { ConsultasService } from './consultas.service';

describe('ConsultasService — consolidado de emisión', () => {
  let service: ConsultasService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: '/api/tesoreria/core/auth' },
      ],
    });
    service = TestBed.inject(ConsultasService);
    http = TestBed.inject(HttpTestingController);
  });

  it('descarga el XLSX desde report con año, mes y plazo', () => {
    service.descargarConsolidadoEmisionXlsx(2026, 3, 30).subscribe();

    const request = http.expectOne(
      '/api/tesoreria/report/chequeras/consolidado/2026/3/30/xlsx',
    );
    expect(request.request.method).toBe('GET');
    expect(request.request.responseType).toBe('blob');
    request.flush(new Blob(['xlsx']));
  });

  it('descarga el PDF desde report con año, mes y plazo', () => {
    service.descargarConsolidadoEmisionPdf(2026, 12, 15).subscribe();

    const request = http.expectOne(
      '/api/tesoreria/report/chequeras/consolidado/2026/12/15/pdf',
    );
    expect(request.request.method).toBe('GET');
    expect(request.request.responseType).toBe('blob');
    request.flush(new Blob(['pdf']));
  });
});
