import { Location } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { API_URL } from '@tesoreria/shared-api';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ASIENTO_ROUTES } from '../../lib.routes';
import { AsientoResponse } from '../movimiento-consulta.service';
import { AsientoComponent } from './asiento';

const CORE = 'http://localhost/api/movimientoConsulta/asiento';

function asiento(debe: number, haber: number): AsientoResponse {
  return {
    fechaContable: '2025-03-03T00:00:00Z',
    ordenContable: 5,
    lineas: [
      {
        fechaContable: '2025-03-03T00:00:00Z',
        ordenContable: 5,
        item: 1,
        numeroCuenta: 11101010001,
        nombreCuenta: 'Caja Mendoza',
        comprobante: null,
        proveedor: null,
        concepto: 'Cobranza',
        debe,
        haber: null,
      },
      {
        fechaContable: '2025-03-03T00:00:00Z',
        ordenContable: 5,
        item: 2,
        numeroCuenta: 41101010001,
        nombreCuenta: 'Aranceles',
        comprobante: 'Recibo',
        proveedor: 'Proveedor SA',
        concepto: 'Cobranza',
        debe: null,
        haber,
      },
    ],
    totalDebe: debe,
    totalHaber: haber,
  };
}

describe('AsientoComponent', () => {
  let harness: RouterTestingHarness;
  let http: HttpTestingController;

  const el = () => harness.routeNativeElement as HTMLElement;
  const q = (s: string) => el().querySelector(s);
  const qa = (s: string) => Array.from(el().querySelectorAll(s));
  const texto = (s: string) => q(s)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'consultas/asiento', children: ASIENTO_ROUTES }]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: 'http://localhost/api' },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create();
  });

  afterEach(() => http.verify());

  // protects=la dirección /consultas/asiento/{dia}/{orden} pide ese asiento y muestra líneas y totales del core; fails_when=no se lee la ruta, se pide otra fecha o se recalculan totales; no_claim=no prueba el core real
  it('abre el asiento de la dirección', async () => {
    await harness.navigateByUrl('/consultas/asiento/2025-03-03/5', AsientoComponent);
    http.expectOne(`${CORE}/2025-03-03T00:00:00Z/5`).flush(asiento(1500.5, 1500.5));
    harness.detectChanges();
    expect(texto('[data-testid="asiento"] h2')).toContain('Asiento 5 · 03/03/2025');
    expect(qa('[data-testid="linea"]')).toHaveLength(2);
    expect(qa('[data-testid="linea"]')[1].textContent).toContain('Proveedor SA');
    expect(texto('[data-testid="total-debe"]')).toBe('1.500,50');
    expect(texto('[data-testid="total-haber"]')).toBe('1.500,50');
    expect(q('[data-testid="descuadrado"]')).toBeNull();
  });

  // protects=un asiento descuadrado se marca con la diferencia; fails_when=no se avisa; no_claim=no prueba el color
  it('marca el asiento descuadrado', async () => {
    await harness.navigateByUrl('/consultas/asiento/2025-03-03/5', AsientoComponent);
    http.expectOne(`${CORE}/2025-03-03T00:00:00Z/5`).flush(asiento(36000, 22000));
    harness.detectChanges();
    expect(texto('[data-testid="descuadrado"]')).toBe('Descuadrado: diferencia 14.000,00');
  });

  // protects=sin dirección no se pide nada y buscar lleva fecha y número a la dirección; fails_when=se consulta solo o la búsqueda no queda enlazable; no_claim=no prueba el teclado
  it('busca un asiento por fecha y número y lo deja en la dirección', async () => {
    const c = await harness.navigateByUrl('/consultas/asiento', AsientoComponent);
    http.expectNone((r) => r.url.startsWith(CORE));
    expect((q('[data-testid="consultar"]') as HTMLButtonElement).disabled).toBe(true);
    c.dia.set('2025-03-03');
    c.orden.set('abc');
    harness.detectChanges();
    expect(c.puedeConsultar()).toBe(false);
    c.orden.set('5');
    c.consultar();
    await harness.fixture.whenStable();
    expect(TestBed.inject(Location).path()).toBe('/consultas/asiento/2025-03-03/5');
    http.expectOne(`${CORE}/2025-03-03T00:00:00Z/5`).flush(asiento(1, 1));
  });

  // protects=el 404 ASIENTO_INEXISTENTE del core se muestra con su message; fails_when=sale un texto genérico o queda un asiento anterior; no_claim=no prueba otros códigos
  it('muestra el 404 del core', async () => {
    await harness.navigateByUrl('/consultas/asiento/2025-03-03/9999', AsientoComponent);
    http.expectOne(`${CORE}/2025-03-03T00:00:00Z/9999`).flush(
      {
        status: 404,
        error: 'Not Found',
        codigo: 'ASIENTO_INEXISTENTE',
        message: 'No hay líneas para el asiento 2025-03-03 / 9999',
      },
      { status: 404, statusText: 'Not Found' },
    );
    harness.detectChanges();
    expect(texto('[data-testid="error"]')).toBe('No hay líneas para el asiento 2025-03-03 / 9999');
    expect(q('[data-testid="asiento"]')).toBeNull();
  });

  // protects=Consultar con la misma fecha y número vuelve a pedir el asiento (reintento tras un error); fails_when=la navegación a la misma dirección se ignora y no sale otro GET; no_claim=no prueba errores de red reales
  it('reintenta el mismo asiento después de un error', async () => {
    const c = await harness.navigateByUrl('/consultas/asiento/2025-03-03/5', AsientoComponent);
    http
      .expectOne(`${CORE}/2025-03-03T00:00:00Z/5`)
      .flush(null, { status: 503, statusText: 'Service Unavailable' });
    harness.detectChanges();
    expect(texto('[data-testid="error"]')).toBe('No se pudo consultar el asiento.');
    c.consultar();
    http.expectOne(`${CORE}/2025-03-03T00:00:00Z/5`).flush(asiento(1, 1));
    harness.detectChanges();
    expect(q('[data-testid="error"]')).toBeNull();
    expect(q('[data-testid="asiento"]')).not.toBeNull();
  });

  // protects=al cambiar de asiento se cancela el pedido anterior y solo se muestra el nuevo; fails_when=una respuesta vieja pisa la dirección actual; no_claim=no mide tiempos reales
  it('cancela el pedido anterior al cambiar de asiento', async () => {
    await harness.navigateByUrl('/consultas/asiento/2025-03-03/5', AsientoComponent);
    const primero = http.expectOne(`${CORE}/2025-03-03T00:00:00Z/5`);
    await harness.navigateByUrl('/consultas/asiento/2025-03-04/6', AsientoComponent);
    expect(primero.cancelled).toBe(true);
    http.expectOne(`${CORE}/2025-03-04T00:00:00Z/6`).flush({ ...asiento(1, 1), ordenContable: 6 });
    harness.detectChanges();
    expect(texto('[data-testid="asiento"] h2')).toContain('Asiento 6');
  });

  // protects=pasar a una dirección inválida o vacía cancela el pedido en curso y limpia error y espera; fails_when=la respuesta vieja aparece bajo la dirección nueva o queda «Consultando…»; no_claim=no prueba el historial del navegador
  it('una dirección inválida o vacía cancela el pedido en curso', async () => {
    const c = await harness.navigateByUrl('/consultas/asiento/2025-03-03/5', AsientoComponent);
    const pendiente = http.expectOne(`${CORE}/2025-03-03T00:00:00Z/5`);
    await harness.navigateByUrl('/consultas/asiento/invalida/0', AsientoComponent);
    expect(pendiente.cancelled).toBe(true);
    expect(c.consultando()).toBe(false);
    expect(texto('[data-testid="error"]')).toContain('no indica un asiento válido');
    await harness.navigateByUrl('/consultas/asiento', AsientoComponent);
    expect(q('[data-testid="error"]')).toBeNull();
  });

  // protects=un número de asiento que no entra en el Integer del core no se pide; fails_when=se manda y el core responde 400 sin mensaje; no_claim=no prueba el tope exacto del core
  it('no acepta números de asiento de más de 9 cifras', async () => {
    const c = await harness.navigateByUrl('/consultas/asiento', AsientoComponent);
    c.dia.set('2025-03-03');
    c.orden.set('9999999999');
    expect(c.puedeConsultar()).toBe(false);
    c.orden.set('999999999');
    expect(c.puedeConsultar()).toBe(true);
  });

  // protects=el campo no deja escribir más de 9 cifras, así «Consultar» no queda deshabilitado sin explicación; fails_when=se quita el tope del campo; no_claim=no prueba el tope del core
  it('el campo del número no admite más de 9 cifras', async () => {
    await harness.navigateByUrl('/consultas/asiento', AsientoComponent);
    expect(q('[data-testid="orden"]')?.getAttribute('maxlength')).toBe('9');
  });

  // protects=una dirección mal formada no llega al core; fails_when=se pide al core y responde 400; no_claim=no prueba fechas imposibles como 31/02
  it('no pide al core con una dirección inválida', async () => {
    await harness.navigateByUrl('/consultas/asiento/03-03-2025/0', AsientoComponent);
    http.expectNone((r) => r.url.startsWith(CORE));
    expect(texto('[data-testid="error"]')).toContain('no indica un asiento válido');
    expect(TestBed.inject(Router).url).toBe('/consultas/asiento/03-03-2025/0');
  });
});
