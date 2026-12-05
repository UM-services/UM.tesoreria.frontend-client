import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Location } from '@angular/common';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { API_URL } from '@tesoreria/shared-api';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AsientoNoCuadrado,
  AsientosNoCuadradosResponse,
  EjercicioContable,
} from '../movimiento-consulta.service';
import { DiferenciaComponent, TAMANO_INICIAL } from './diferencia';

const CONSULTA = 'http://localhost/api/movimientoConsulta/noCuadrados';
const EJERCICIOS = 'http://localhost/api/ejercicio/';

const EJERCICIOS_CORE: EjercicioContable[] = [
  {
    ejercicioId: 25,
    nombre: 'Ejercicio Económico 2025',
    fechaInicio: '2025-03-01T00:00:00+0000',
    fechaFinal: '2026-02-28T00:00:00+0000',
  },
  {
    ejercicioId: 26,
    nombre: 'Ejercicio Económico 2026',
    fechaInicio: '2026-03-01T00:00:00+0000',
    fechaFinal: '2027-02-28T00:00:00+0000',
  },
];

function noCuadrado(
  orden: number,
  debe: number,
  haber: number,
  diferencia: number,
): AsientoNoCuadrado {
  return {
    fechaContable: '2017-12-07T00:00:00Z',
    ordenContable: orden,
    lineas: [
      {
        fechaContable: '2017-12-07T00:00:00Z',
        ordenContable: orden,
        item: 1,
        numeroCuenta: 11101010001,
        nombreCuenta: 'Caja Mendoza',
        comprobante: null,
        proveedor: null,
        concepto: 'Ajuste',
        debe,
        haber: null,
      },
      {
        fechaContable: '2017-12-07T00:00:00Z',
        ordenContable: orden,
        item: 2,
        numeroCuenta: 21101010001,
        nombreCuenta: 'Proveedores',
        comprobante: 'Factura A',
        proveedor: 'Proveedor SA',
        concepto: 'Ajuste',
        debe: null,
        haber,
      },
    ],
    totalDebe: debe,
    totalHaber: haber,
    diferencia,
  };
}

function respuesta(asientos: AsientoNoCuadrado[]): AsientosNoCuadradosResponse {
  return { desde: '2017-12-01T00:00:00Z', hasta: '2017-12-31T00:00:00Z', asientos };
}

describe('DiferenciaComponent', () => {
  let fixture: ComponentFixture<DiferenciaComponent>;
  let c: DiferenciaComponent;
  let http: HttpTestingController;

  const el = () => fixture.nativeElement as HTMLElement;
  const q = (s: string) => el().querySelector(s);
  const qa = (s: string) => Array.from(el().querySelectorAll(s));
  const texto = (s: string) => q(s)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

  function consultarCon(r: AsientosNoCuadradosResponse): void {
    c.consultar();
    http.expectOne(CONSULTA).flush(r);
    fixture.detectChanges();
  }

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2017, 11, 18, 12, 0, 0));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: 'http://localhost/api' },
      ],
    });
    fixture = TestBed.createComponent(DiferenciaComponent);
    c = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne(EJERCICIOS).flush(EJERCICIOS_CORE);
    fixture.detectChanges();
  });

  afterEach(() => {
    http.verify();
    vi.useRealTimers();
  });

  // protects=al abrir quedan las fechas del mes actual y no se consulta solo; fails_when=se llama al core al entrar; no_claim=no prueba el core real
  it('abre con el mes actual sin consultar', () => {
    expect(c.desde()).toBe('2017-12-01');
    expect(c.hasta()).toBe('2017-12-31');
    http.expectNone(CONSULTA);
  });

  // protects=el ejercicio es un <select> con las opciones del catálogo del core (más nuevo primero) y elegirlo pone sus fechas; fails_when=se vuelve a escribir el ejercicio a mano o las fechas no cambian; no_claim=no prueba el catálogo real
  it('contrato de UI: ejercicio en un select alimentado por GET /ejercicio/', () => {
    const select = q('[data-testid="ejercicio"]') as HTMLSelectElement;
    expect(select.tagName).toBe('SELECT');
    const opciones = Array.from(select.options)
      .filter((o) => o.value !== '')
      .map((o) => o.value);
    expect(opciones).toEqual(['26', '25']);
    expect(qa('ui-input-fecha')).toHaveLength(2);
    select.value = '25';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(c.desde()).toBe('2025-03-01');
    expect(c.hasta()).toBe('2026-02-28');
  });

  it('conserva el primer dígito al reemplazar una fecha prellenada', async () => {
    await fixture.whenStable();
    const campo = q('#dif-desde') as HTMLInputElement;
    expect(campo.value).toBe('01/12/2017');

    campo.value = '0';
    campo.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(c.desde()).toBe('');
    expect(campo.value).toBe('0');

    campo.value = '01/03/2017';
    campo.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(c.desde()).toBe('2017-03-01');
  });

  // protects=el pedido lleva {desde, hasta} a medianoche UTC; fails_when=cambia el cuerpo o se corre el día; no_claim=no prueba el cálculo del core
  it('consulta con el rango a medianoche UTC', () => {
    c.consultar();
    const req = http.expectOne(CONSULTA);
    expect(req.request.body).toEqual({
      desde: '2017-12-01T00:00:00Z',
      hasta: '2017-12-31T00:00:00Z',
    });
    req.flush(respuesta([]));
  });

  // protects=un rango invertido o de más de 400 días no se pide y se explica; fails_when=se llama al core con un rango que rechaza; no_claim=el tope definitivo es del core
  it('no consulta con un rango inválido', () => {
    c.desde.set('2017-12-31');
    c.hasta.set('2017-12-01');
    fixture.detectChanges();
    expect(texto('[data-testid="problema-fechas"]')).toContain('posterior');
    expect((q('[data-testid="consultar"]') as HTMLButtonElement).disabled).toBe(true);
    c.consultar();
    http.expectNone(CONSULTA);
  });

  // protects=cada asiento muestra totales y la diferencia que informa el core, con formato es-AR, y enlaza a la consulta de asiento; fails_when=se recalcula la diferencia, falta una columna o el enlace no lleva día y orden; no_claim=no prueba el estilo
  it('muestra los asientos con la diferencia del core y el enlace al asiento', () => {
    consultarCon(respuesta([noCuadrado(5, 36000, 22000, 14000), noCuadrado(9, 0.1, 0.11, -0.01)]));
    expect(texto('[data-testid="resumen-cantidad"]')).toContain('2 asientos');
    const asientos = qa('[data-testid="asiento"]');
    expect(asientos).toHaveLength(2);
    expect(asientos[0].textContent).toContain('07/12/2017');
    expect(asientos[0].querySelector('[data-testid="diferencia"]')?.textContent?.trim()).toBe(
      '14.000,00',
    );
    expect(asientos[1].querySelector('[data-testid="diferencia"]')?.textContent?.trim()).toBe(
      '-0,01',
    );
    const enlace = asientos[0].querySelector('[data-testid="abrir-asiento"]') as HTMLAnchorElement;
    expect(enlace.getAttribute('href')).toBe('/consultas/asiento/2017-12-07/5');
  });

  // protects=las líneas se despliegan por asiento y se vuelven a ocultar; fails_when=se abren todas, ninguna o no se ocultan; no_claim=no prueba la accesibilidad completa
  it('despliega y oculta las líneas de un asiento', () => {
    consultarCon(respuesta([noCuadrado(5, 36000, 22000, 14000), noCuadrado(9, 1, 2, -1)]));
    expect(qa('[data-testid="linea"]')).toHaveLength(0);
    const boton = qa('[data-testid="alternar-lineas"]')[0] as HTMLButtonElement;
    boton.click();
    fixture.detectChanges();
    expect(qa('[data-testid="linea"]')).toHaveLength(2);
    expect(boton.getAttribute('aria-expanded')).toBe('true');
    expect(qa('[data-testid="linea"]')[1].textContent).toContain('Proveedor SA');
    boton.click();
    fixture.detectChanges();
    expect(qa('[data-testid="linea"]')).toHaveLength(0);
  });

  // protects=con miles de asientos solo la página activa llega al DOM y paginar no llama al core; fails_when=se dibujan todos los asientos de un rango grande; no_claim=no mide memoria
  it('pagina los asientos en el cliente', () => {
    consultarCon(respuesta(Array.from({ length: 120 }, (_, i) => noCuadrado(i + 1, 2, 1, 1))));
    expect(qa('[data-testid="asiento"]')).toHaveLength(TAMANO_INICIAL);
    expect(texto('[data-testid="pagina"]')).toBe('Página 1 de 3');
    c.irA(2);
    fixture.detectChanges();
    expect(qa('[data-testid="asiento"]')).toHaveLength(20);
    c.cambiarTamano('100');
    fixture.detectChanges();
    expect(c.pagina()).toBe(0);
    expect(qa('[data-testid="asiento"]')).toHaveLength(100);
    http.expectNone(CONSULTA);
  });

  // protects=sin asientos descuadrados se dice que todo cuadra; fails_when=queda una tabla vacía sin explicación; no_claim=no prueba el core
  it('avisa cuando todos los asientos cuadran', () => {
    consultarCon(respuesta([]));
    expect(texto('[data-testid="sin-diferencias"]')).toContain('cuadran');
    expect(q('[data-testid="tabla"]')).toBeNull();
  });

  // protects=un rechazo del core (409 con codigo y message) se muestra con su message; fails_when=sale un texto genérico o queda el resultado anterior; no_claim=no prueba qué reglas lo generan
  it('muestra el message del rechazo del core', () => {
    consultarCon(respuesta([noCuadrado(5, 1, 2, -1)]));
    c.consultar();
    http.expectOne(CONSULTA).flush(
      {
        status: 409,
        error: 'Conflict',
        codigo: 'RANGO_DEMASIADO_LARGO',
        message: 'El rango tiene 500 días y el máximo es 400: acorte el rango',
      },
      { status: 409, statusText: 'Conflict' },
    );
    fixture.detectChanges();
    expect(texto('[data-testid="error"]')).toBe(
      'El rango tiene 500 días y el máximo es 400: acorte el rango',
    );
    expect(q('[data-testid="tabla"]')).toBeNull();
  });
});

describe('DiferenciaComponent con el rango en la dirección', () => {
  // protects=«Volver» desde un asiento recupera la consulta: el rango queda en la dirección y al abrir con él se consulta solo; fails_when=se pierde el rango o no se vuelve a consultar; no_claim=no prueba el historial real del navegador
  it('guarda el rango en la dirección y lo consulta al volver', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'consultas/diferencia', component: DiferenciaComponent }]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: 'http://localhost/api' },
      ],
    });
    const http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create();
    const c = await harness.navigateByUrl(
      '/consultas/diferencia?desde=2017-12-01&hasta=2017-12-31',
      DiferenciaComponent,
    );
    http.expectOne(EJERCICIOS).flush([]);
    const req = http.expectOne(CONSULTA);
    expect(req.request.body).toEqual({
      desde: '2017-12-01T00:00:00Z',
      hasta: '2017-12-31T00:00:00Z',
    });
    req.flush(respuesta([]));
    c.desde.set('2018-01-01');
    c.hasta.set('2018-01-31');
    c.consultar();
    http.expectOne(CONSULTA).flush(respuesta([]));
    await harness.fixture.whenStable();
    expect(TestBed.inject(Location).path()).toBe(
      '/consultas/diferencia?desde=2018-01-01&hasta=2018-01-31',
    );
    http.verify();
  });

  // protects=un rango inválido en la dirección no se consulta; fails_when=se pide al core con fechas mal formadas; no_claim=no cubre todas las fechas imposibles
  it('ignora un rango inválido en la dirección', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'consultas/diferencia', component: DiferenciaComponent }]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: 'http://localhost/api' },
      ],
    });
    const http = TestBed.inject(HttpTestingController);
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(
      '/consultas/diferencia?desde=2017-12&hasta=2017-12-31',
      DiferenciaComponent,
    );
    http.expectOne(EJERCICIOS).flush([]);
    http.expectNone(CONSULTA);
    http.verify();
  });
});
