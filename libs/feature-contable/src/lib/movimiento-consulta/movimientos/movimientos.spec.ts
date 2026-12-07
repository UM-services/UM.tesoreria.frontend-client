import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { API_URL } from '@tesoreria/shared-api';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  LineaMovimientoContable,
  MovimientosContablesResponse,
} from '../movimiento-consulta.service';
import { MovimientosComponent, TAMANO_INICIAL } from './movimientos';

const CONSULTA = 'http://localhost/api/movimientoConsulta/movimientos';
const EJERCICIOS = 'http://localhost/api/ejercicio/';

function linea(i: number, extra: Partial<LineaMovimientoContable> = {}): LineaMovimientoContable {
  return {
    fechaContable: '2025-03-03T00:00:00Z',
    ordenContable: Math.floor(i / 2) + 1,
    item: (i % 2) + 1,
    numeroCuenta: 11101010001,
    nombreCuenta: 'Caja Mendoza',
    comprobante: 'Factura A',
    proveedorId: 77,
    proveedor: 'Proveedor SA',
    cuitProveedor: '30-12345678-9',
    concepto: `Concepto ${i}`,
    debe: i % 2 === 0 ? 100 : null,
    haber: i % 2 === 0 ? null : 100,
    ...extra,
  };
}

function respuesta(cantidad: number): MovimientosContablesResponse {
  return {
    desde: '2025-03-01T00:00:00Z',
    hasta: '2025-03-31T00:00:00Z',
    lineas: Array.from({ length: cantidad }, (_, i) => linea(i)),
    totalDebe: 1234567.89,
    totalHaber: 1234567.89,
  };
}

describe('MovimientosComponent', () => {
  let fixture: ComponentFixture<MovimientosComponent>;
  let c: MovimientosComponent;
  let http: HttpTestingController;

  const el = () => fixture.nativeElement as HTMLElement;
  const q = (s: string) => el().querySelector(s);
  const qa = (s: string) => Array.from(el().querySelectorAll(s));
  const texto = (s: string) => q(s)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

  function consultarCon(r: MovimientosContablesResponse): void {
    c.consultar();
    http.expectOne(CONSULTA).flush(r);
    fixture.detectChanges();
  }

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2025, 2, 10, 12, 0, 0));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: 'http://localhost/api' },
      ],
    });
    fixture = TestBed.createComponent(MovimientosComponent);
    c = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne(EJERCICIOS).flush([]);
    fixture.detectChanges();
  });

  afterEach(() => {
    http.verify();
    vi.useRealTimers();
  });

  // protects=el pedido lleva el mes actual a medianoche UTC y solo sale al pulsar Consultar; fails_when=se consulta solo o se corre el día; no_claim=no prueba el core
  it('consulta el rango elegido al pulsar Consultar', () => {
    http.expectNone(CONSULTA);
    c.consultar();
    const req = http.expectOne(CONSULTA);
    expect(req.request.body).toEqual({
      desde: '2025-03-01T00:00:00Z',
      hasta: '2025-03-31T00:00:00Z',
    });
    req.flush(respuesta(0));
    fixture.detectChanges();
    expect(texto('[data-testid="sin-movimientos"]')).toContain('No hay movimientos');
  });

  // protects=un rango invertido o de más de 400 días no se pide al core; fails_when=sale el POST y el core responde 409; no_claim=no prueba el aviso en pantalla
  it('no consulta con un rango inválido', () => {
    c.desde.set('2025-03-10');
    c.hasta.set('2025-03-01');
    c.consultar();
    c.desde.set('2024-01-01');
    c.hasta.set('2025-03-01');
    c.consultar();
    http.expectNone(CONSULTA);
  });

  // protects=el aviso de espera aparece solo con más de 31 días; fails_when=falta el aviso en un rango largo o aparece en uno corto; no_claim=no prueba el tiempo real del core
  it('avisa que el rango largo puede demorar', () => {
    c.desde.set('2025-03-01');
    c.hasta.set('2025-04-01');
    c.consultar();
    fixture.detectChanges();
    expect(q('[data-testid="aviso-espera"]')).not.toBeNull();
    http.expectOne(CONSULTA).flush(respuesta(0));
    fixture.detectChanges();
    c.hasta.set('2025-03-31');
    c.consultar();
    fixture.detectChanges();
    expect(q('[data-testid="aviso-espera"]')).toBeNull();
    http.expectOne(CONSULTA).flush(respuesta(0));
  });

  // protects=cada línea muestra comprobante, proveedor y CUIT, y los totales son los del core; fails_when=falta una columna o se recalculan los totales; no_claim=no prueba el estilo
  it('muestra las columnas de la línea y los totales del core', () => {
    consultarCon(respuesta(2));
    expect(texto('[data-testid="resumen-lineas"]')).toBe('2');
    expect(texto('[data-testid="resumen-debe"]')).toBe('1.234.567,89');
    expect(texto('[data-testid="resumen-haber"]')).toBe('1.234.567,89');
    const celdas = Array.from(qa('[data-testid="linea"]')[0].querySelectorAll('td')).map((td) =>
      td.textContent?.trim(),
    );
    expect(celdas).toEqual([
      '03/03/2025',
      '1',
      '1',
      '11101010001',
      'Caja Mendoza',
      'Factura A',
      'Proveedor SA',
      '30-12345678-9',
      'Concepto 0',
      '100,00',
      '',
    ]);
    const enlace = qa('[data-testid="abrir-asiento"]')[0] as HTMLAnchorElement;
    expect(enlace.getAttribute('href')).toBe('/consultas/asiento/2025-03-03/1');
  });

  // protects=con muchas líneas solo la página activa llega al DOM y paginar no vuelve a llamar al core; fails_when=se dibujan todas las líneas o se repite el pedido; no_claim=no mide memoria
  it('pagina las líneas en el cliente', () => {
    consultarCon(respuesta(1050));
    expect(qa('[data-testid="linea"]')).toHaveLength(TAMANO_INICIAL);
    expect(texto('[data-testid="pagina"]')).toBe('Página 1 de 11');
    c.irA(10);
    fixture.detectChanges();
    expect(qa('[data-testid="linea"]')).toHaveLength(50);
    c.cambiarTamano('500');
    fixture.detectChanges();
    expect(c.pagina()).toBe(0);
    expect(texto('[data-testid="pagina"]')).toBe('Página 1 de 3');
    c.cambiarTamano('7');
    expect(c.tamano()).toBe(500);
    http.expectNone(CONSULTA);
  });

  // protects=el rechazo del core (409 DEMASIADOS_MOVIMIENTOS) muestra su message; fails_when=sale un texto genérico; no_claim=no prueba el tope real
  it('muestra el message del rechazo del core', () => {
    c.consultar();
    http.expectOne(CONSULTA).flush(
      {
        status: 409,
        error: 'Conflict',
        codigo: 'DEMASIADOS_MOVIMIENTOS',
        message: 'El rango tiene 120000 movimientos y el máximo es 100000: acorte el rango',
      },
      { status: 409, statusText: 'Conflict' },
    );
    fixture.detectChanges();
    expect(texto('[data-testid="error"]')).toContain('120000 movimientos');
    expect(q('[data-testid="resumen"]')).toBeNull();
  });
});

describe('MovimientosComponent con el rango en la dirección', () => {
  // protects=al volver desde un asiento la consulta se recupera desde la dirección; fails_when=la pantalla vuelve vacía con el mes actual; no_claim=no prueba el historial real
  it('consulta el rango de la dirección al abrir', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'consultas/movimientos', component: MovimientosComponent }]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: 'http://localhost/api' },
      ],
    });
    const http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create();
    const c = await harness.navigateByUrl(
      '/consultas/movimientos?desde=2025-03-03&hasta=2025-03-09',
      MovimientosComponent,
    );
    http.expectOne(EJERCICIOS).flush([]);
    const req = http.expectOne(CONSULTA);
    expect(req.request.body).toEqual({
      desde: '2025-03-03T00:00:00Z',
      hasta: '2025-03-09T00:00:00Z',
    });
    req.flush(respuesta(3));
    harness.detectChanges();
    expect(c.desde()).toBe('2025-03-03');
    expect(c.cantidadLineas()).toBe(3);
    http.verify();
  });
});
