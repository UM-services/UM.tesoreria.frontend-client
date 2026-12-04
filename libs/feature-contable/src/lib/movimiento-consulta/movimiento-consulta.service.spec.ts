import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_URL } from '@tesoreria/shared-api';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { MovimientoConsultaService } from './movimiento-consulta.service';

const CORE = 'http://localhost/api/tesoreria/core';
const RANGO = { desde: '2025-03-01T00:00:00Z', hasta: '2025-03-31T00:00:00Z' };

describe('MovimientoConsultaService', () => {
  let servicio: MovimientoConsultaService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: `${CORE}/auth` },
      ],
    });
    servicio = TestBed.inject(MovimientoConsultaService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  // protects=Diferencia pide al core por POST con {desde, hasta} y sin el sufijo /auth del API_URL; fails_when=cambia la ruta, el verbo o el cuerpo; no_claim=no prueba la respuesta real del core
  it('noCuadrados hace POST /movimientoConsulta/noCuadrados con el rango', () => {
    servicio.noCuadrados(RANGO).subscribe();
    const req = http.expectOne(`${CORE}/movimientoConsulta/noCuadrados`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(RANGO);
    req.flush({ desde: RANGO.desde, hasta: RANGO.hasta, asientos: [] });
  });

  // protects=Movimientos pide al core por POST con {desde, hasta}; fails_when=cambia la ruta, el verbo o el cuerpo; no_claim=no prueba la respuesta real del core
  it('movimientos hace POST /movimientoConsulta/movimientos con el rango', () => {
    servicio.movimientos(RANGO).subscribe();
    const req = http.expectOne(`${CORE}/movimientoConsulta/movimientos`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(RANGO);
    req.flush({ desde: RANGO.desde, hasta: RANGO.hasta, lineas: [], totalDebe: 0, totalHaber: 0 });
  });

  // protects=la fecha del asiento viaja con hora y offset (el core la exige ISO DATE_TIME); fails_when=se manda solo el día y el core responde 400 PARAMETRO_INVALIDO; no_claim=no prueba fechas con otro offset
  it('asiento hace GET /movimientoConsulta/asiento/{dia}T00:00:00Z/{orden}', () => {
    servicio.asiento('2025-03-03', 5).subscribe();
    const req = http.expectOne(`${CORE}/movimientoConsulta/asiento/2025-03-03T00:00:00Z/5`);
    expect(req.request.method).toBe('GET');
    req.flush({
      fechaContable: '2025-03-03T00:00:00Z',
      ordenContable: 5,
      lineas: [],
      totalDebe: 0,
      totalHaber: 0,
    });
  });

  // protects=el catálogo de ejercicios sale de GET /ejercicio/; fails_when=se usa otra ruta; no_claim=no prueba el orden
  it('ejercicios hace GET /ejercicio/', () => {
    servicio.ejercicios().subscribe();
    http.expectOne(`${CORE}/ejercicio/`).flush([]);
  });
});
