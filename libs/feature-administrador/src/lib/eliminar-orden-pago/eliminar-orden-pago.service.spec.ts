import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_URL } from '@tesoreria/shared-api';
import { afterEach, describe, expect, it } from 'vitest';
import { EliminarOrdenPagoService } from './eliminar-orden-pago.service';

describe('EliminarOrdenPagoService', () => {
  const BASE = '/api/tesoreria/core/pagos/ordenPago/eliminables';
  let http: HttpTestingController;
  let service: EliminarOrdenPagoService;

  function crear() {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: '/api/tesoreria/core/auth' },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(EliminarOrdenPagoService);
  }

  afterEach(() => {
    http.verify();
    TestBed.resetTestingModule();
  });

  it('lista las candidatas del ejercicio', () => {
    crear();
    service.candidatas(2019).subscribe();
    const req = http.expectOne(`${BASE}/2019`);
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('elimina una orden con DELETE', () => {
    crear();
    service.eliminar(7).subscribe();
    const req = http.expectOne(`${BASE}/7`);
    expect(req.request.method).toBe('DELETE');
    req.flush({});
  });

  it('elimina varias con POST y los ids en el cuerpo', () => {
    crear();
    service.eliminarVarias(2019, [7, 8]).subscribe();
    const req = http.expectOne(`${BASE}/2019/eliminar`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ proveedorMovimientoIds: [7, 8] });
    req.flush({ eliminadas: [], rechazadas: [] });
  });
});
