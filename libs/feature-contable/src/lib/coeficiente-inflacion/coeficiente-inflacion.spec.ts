import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { API_URL } from '@tesoreria/shared-api';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CoeficienteInflacionComponent,
  mesAnterior,
  mesSiguiente,
  parsearCoeficiente,
} from './coeficiente-inflacion';

const URL = 'http://localhost/api/coeficienteInflacion';

const MARZO_2026 = { coeficienteinflacionId: 4, anho: 2026, mes: 3, coeficiente: 1.045 };

describe('periodos y coeficiente', () => {
  // protects=de enero se pasa a diciembre del año anterior y de diciembre a enero del siguiente; fails_when=el año no cambia o el mes se sale de 1-12; no_claim=no prueba la pantalla
  it('mes anterior y siguiente cruzan el año', () => {
    expect(mesAnterior({ mes: 1, anho: 2026 })).toEqual({ mes: 12, anho: 2025 });
    expect(mesAnterior({ mes: 5, anho: 2026 })).toEqual({ mes: 4, anho: 2026 });
    expect(mesSiguiente({ mes: 12, anho: 2026 })).toEqual({ mes: 1, anho: 2027 });
    expect(mesSiguiente({ mes: 5, anho: 2026 })).toEqual({ mes: 6, anho: 2026 });
  });

  // protects=el coeficiente se acepta con coma o punto y se rechaza lo que no es número; fails_when=«1,045» da NaN o «abc» se acepta; no_claim=no valida el rango (lo hace el core)
  it('parsea coma o punto decimal', () => {
    expect(parsearCoeficiente('1,0450')).toBe(1.045);
    expect(parsearCoeficiente(' 1.045 ')).toBe(1.045);
    expect(parsearCoeficiente('')).toBeNull();
    expect(parsearCoeficiente('abc')).toBeNull();
    expect(parsearCoeficiente('1,2,3')).toBeNull();
    expect(parsearCoeficiente('-1')).toBeNull();
  });
});

describe('CoeficienteInflacionComponent', () => {
  let fixture: ComponentFixture<CoeficienteInflacionComponent>;
  let c: CoeficienteInflacionComponent;
  let http: HttpTestingController;

  const el = () => fixture.nativeElement as HTMLElement;
  const boton = (texto: RegExp) =>
    Array.from(el().querySelectorAll('button')).find(
      (b) => texto.test(b.textContent ?? '') || texto.test(b.getAttribute('aria-label') ?? ''),
    ) as HTMLButtonElement;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 2, 15)); // marzo de 2026, hora local
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: 'http://localhost/api' },
      ],
    });
    fixture = TestBed.createComponent(CoeficienteInflacionComponent);
    c = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  afterEach(() => {
    http.verify();
    vi.useRealTimers();
  });

  // protects=al abrir consulta el mes y año actuales y muestra el coeficiente con 4 decimales; fails_when=se consulta otro mes o se muestra «1,045»; no_claim=no prueba el formato de otras configuraciones regionales
  it('al abrir consulta el mes actual', () => {
    http.expectOne(`${URL}/2026/3`).flush(MARZO_2026);
    expect(c.mes()).toBe('3');
    expect(c.anho()).toBe('2026');
    expect(c.coeficiente()).toBe('1,0450');
  });

  // protects=un mes sin registro (404) muestra 0,0000 como el VB6 y no es un error; fails_when=aparece un mensaje de error o queda el valor anterior; no_claim=no prueba otros errores
  it('sin registro muestra 0,0000', () => {
    http.expectOne(`${URL}/2026/3`).flush({ message: 'no hay' }, { status: 404, statusText: 'Not Found' });
    expect(c.coeficiente()).toBe('0,0000');
    expect(c.errorMessage()).toBe('');
    expect(c.consultaFallida()).toBe(false);
  });

  // protects=«<» y «>» cambian de mes, cruzan el año y consultan el nuevo mes; fails_when=el año no cambia en enero o no se vuelve a consultar; no_claim=no prueba el teclado
  it('los botones cambian de mes y consultan', () => {
    http.expectOne(`${URL}/2026/3`).flush(MARZO_2026);
    c.mes.set('1');
    fixture.detectChanges();
    boton(/Mes anterior/).click();
    http.expectOne(`${URL}/2025/12`).flush({ ...MARZO_2026, anho: 2025, mes: 12, coeficiente: 1.1 });
    expect(c.mes()).toBe('12');
    expect(c.anho()).toBe('2025');
    expect(c.coeficiente()).toBe('1,1000');

    fixture.detectChanges();
    boton(/Mes siguiente/).click();
    http.expectOne(`${URL}/2026/1`).flush({}, { status: 404, statusText: 'Not Found' });
    expect(c.mes()).toBe('1');
    expect(c.anho()).toBe('2026');
  });

  // protects=al cambiar el mes a mano se consulta ese mes; fails_when=el cambio de campo no dispara la consulta; no_claim=no prueba el evento blur real del navegador
  it('al cambiar el mes del campo consulta ese mes', () => {
    http.expectOne(`${URL}/2026/3`).flush(MARZO_2026);
    const campo = el().querySelector('#mes-coeficiente') as HTMLInputElement;
    campo.value = '7';
    campo.dispatchEvent(new Event('input'));
    campo.dispatchEvent(new Event('change'));
    http.expectOne(`${URL}/2026/7`).flush({ ...MARZO_2026, mes: 7, coeficiente: 1.2 });
    expect(c.coeficiente()).toBe('1,2000');
  });

  // protects=si el usuario cambia de mes antes de que responda la consulta anterior, esa respuesta se descarta; fails_when=la respuesta vieja pisa el coeficiente del mes elegido; no_claim=no prueba la cancelación en el servidor
  it('una respuesta vieja no pisa el mes elegido', () => {
    const vieja = http.expectOne(`${URL}/2026/3`);
    c.mes.set('4');
    c.consultar();
    const nueva = http.expectOne(`${URL}/2026/4`);
    expect(vieja.cancelled).toBe(true);
    nueva.flush({ ...MARZO_2026, mes: 4, coeficiente: 1.3 });
    expect(c.coeficiente()).toBe('1,3000');
  });

  // protects=guardar manda PUT con año, mes y el número parseado (acepta coma) y muestra «Registrado»; fails_when=se manda el texto, se usa otro mes o no se confirma; no_claim=no prueba la persistencia del core
  it('guarda el coeficiente del mes', () => {
    http.expectOne(`${URL}/2026/3`).flush({}, { status: 404, statusText: 'Not Found' });
    const campo = el().querySelector('#valor-coeficiente') as HTMLInputElement;
    campo.value = '1,0450';
    campo.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    boton(/Guardar/).click();
    const req = http.expectOne(`${URL}/2026/3`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ coeficiente: 1.045 });
    req.flush(MARZO_2026);
    expect(c.successMessage()).toBe('Registrado.');
    expect(c.coeficiente()).toBe('1,0450');
  });

  // protects=con coeficiente 0, vacío o inválido no se llama al core, y el error se muestra solo después de editar; fails_when=se manda el PUT o el 0,0000 de un mes sin dato aparece en rojo; no_claim=no prueba la validación del core
  it('no guarda un coeficiente que no es mayor a 0', () => {
    http.expectOne(`${URL}/2026/3`).flush({}, { status: 404, statusText: 'Not Found' });
    fixture.detectChanges();
    expect(c.valorInvalido()).toBe(true);
    expect(el().textContent).not.toContain('mayor a 0');
    expect(boton(/Guardar/).disabled).toBe(true);

    c.setCoeficiente('0');
    fixture.detectChanges();
    expect(el().textContent).toContain('mayor a 0');
    c.guardar();
    c.setCoeficiente('abc');
    c.guardar();
    http.expectNone(`${URL}/2026/3`);
  });

  // protects=con mes o año fuera de rango no se consulta ni se guarda; fails_when=se pide /2026/13 o se guarda con año vacío; no_claim=no prueba el mensaje del core
  it('mes o año inválidos no llaman al core', () => {
    http.expectOne(`${URL}/2026/3`).flush(MARZO_2026);
    c.mes.set('13');
    c.consultar();
    expect(c.errorMessage()).toContain('mes de 1 a 12');
    c.setCoeficiente('1,5');
    c.guardar();
    c.mes.set('3');
    c.anho.set('');
    c.guardar();
    http.expectNone(() => true);
  });

  // protects=mientras la consulta del mes nuevo está en curso, Guardar no manda el valor del mes anterior; fails_when=se guarda el coeficiente viejo en el mes nuevo; no_claim=no prueba el orden real de blur y click
  it('no guarda mientras se consulta otro mes', () => {
    http.expectOne(`${URL}/2026/3`).flush(MARZO_2026);
    c.mes.set('4');
    c.consultar();
    c.guardar();
    const consulta = http.expectOne(`${URL}/2026/4`);
    http.expectNone((r) => r.method === 'PUT');
    consulta.flush({}, { status: 404, statusText: 'Not Found' });
  });

  // protects=si el core rechaza el guardado se muestra su mensaje y el coeficiente tipeado queda para corregir; fails_when=aparece el mensaje genérico o se borra el valor; no_claim=no prueba otros códigos
  it('muestra el mensaje del core si rechaza el guardado', () => {
    http.expectOne(`${URL}/2026/3`).flush(MARZO_2026);
    c.setCoeficiente('2');
    c.guardar();
    http
      .expectOne(`${URL}/2026/3`)
      .flush({ message: 'El coeficiente debe ser mayor a 0' }, { status: 400, statusText: 'Bad Request' });
    expect(c.errorMessage()).toBe('El coeficiente debe ser mayor a 0');
    expect(c.coeficiente()).toBe('2');
    expect(c.guardando()).toBe(false);
  });

  // protects=si falla la consulta se avisa, no se puede guardar y «Reintentar» consulta de nuevo; fails_when=se guarda sin saber qué había o no hay forma de reintentar; no_claim=no prueba reintentos automáticos
  it('si falla la consulta no deja guardar y permite reintentar', () => {
    http.expectOne(`${URL}/2026/3`).flush({}, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();
    expect(c.consultaFallida()).toBe(true);
    expect(c.errorMessage()).toBe('No se pudo consultar el coeficiente.');
    c.setCoeficiente('1,5');
    expect(c.puedeGuardar()).toBe(false);

    boton(/Reintentar/).click();
    http.expectOne(`${URL}/2026/3`).flush(MARZO_2026);
    expect(c.consultaFallida()).toBe(false);
    expect(c.errorMessage()).toBe('');
  });
});