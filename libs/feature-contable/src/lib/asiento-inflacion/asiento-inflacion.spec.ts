import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { API_URL } from '@tesoreria/shared-api';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AsientoInflacionComponent } from './asiento-inflacion';

const CORE = 'http://localhost/api';

const RESPUESTA = {
  fecha: '2027-02-28T00:00:00Z',
  orden: 77,
  vinculo: 'Asiento Inflación',
  totalDebe: 200,
  totalHaber: 200,
  cuadra: true,
  lineas: [
    { numeroCuenta: 40101020001, nombreCuenta: 'Sueldos', debita: 1, importe: 200 },
    { numeroCuenta: 30101010001, nombreCuenta: 'Cuotas', debita: 0, importe: 200 },
  ],
};

describe('AsientoInflacionComponent', () => {
  let fixture: ComponentFixture<AsientoInflacionComponent>;
  let c: AsientoInflacionComponent;
  let http: HttpTestingController;

  const el = () => fixture.nativeElement as HTMLElement;
  const boton = (texto: RegExp) =>
    Array.from(el().querySelectorAll('button')).find((b) => texto.test(b.textContent ?? '')) as HTMLButtonElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: `${CORE}/auth` },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AsientoInflacionComponent);
    c = fixture.componentInstance;
    fixture.detectChanges();
    http.expectOne(`${CORE}/ejercicio/`).flush([
      { ejercicioId: 15, nombre: 'Ejercicio 2026' },
      { ejercicioId: 16, nombre: null },
    ]);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  // protects=el combo ofrece los ejercicios del core, con «Ejercicio N» cuando no tienen nombre; fails_when=la lista no se carga o el nombre vacío deja la opción en blanco; no_claim=no prueba el core
  it('carga los ejercicios en el combo', () => {
    const opciones = Array.from(el().querySelectorAll('option')).map((o) => o.textContent?.trim());
    expect(opciones).toEqual(['Elegí un ejercicio', 'Ejercicio 2026', 'Ejercicio 16']);
  });

  // protects=sin ejercicio no se pide confirmación ni se llama al core; fails_when=se abre la confirmación o sale un POST sin ejercicio; no_claim=no valida que el ejercicio exista
  it('exige elegir el ejercicio', () => {
    boton(/Cuentas Resultado/).click();
    fixture.detectChanges();

    expect(c.errorMessage()).toBe('Elegí el ejercicio.');
    expect(c.pendiente()).toBeNull();
    http.expectNone(() => true);
  });

  // protects=el botón solo pide confirmación y el POST sale recién al confirmar; fails_when=genera sin confirmar; no_claim=no prueba el cálculo (es del core)
  it('pide confirmación antes de generar', () => {
    c.setEjercicio('15');
    boton(/Cuentas Bienes de Uso/).click();
    fixture.detectChanges();

    expect(c.pendiente()).toBe('bienes-uso');
    expect(el().textContent).toContain('Cuentas Bienes de Uso');
    http.expectNone(() => true);
  });

  // protects=cancelar descarta el pedido sin llamar al core; fails_when=queda la confirmación abierta o sale un POST; no_claim=nada del estado del ejercicio
  it('cancelar no genera nada', () => {
    c.setEjercicio('15');
    c.pedir('resultado');
    fixture.detectChanges();

    boton(/Cancelar/).click();
    fixture.detectChanges();

    expect(c.pendiente()).toBeNull();
    http.expectNone(() => true);
  });

  // protects=al confirmar se hace POST a /asientoInflacion/{ejercicio}/{variante} y se muestran orden, líneas y totales; fails_when=la URL o la variante cambian, o no se muestra el resultado; no_claim=no prueba que el core grabe
  it('confirma, genera y muestra el asiento', () => {
    c.setEjercicio('15');
    c.pedir('resultado');
    fixture.detectChanges();

    boton(/^\s*Generar\s*$/).click();
    const pedido = http.expectOne(`${CORE}/asientoInflacion/15/resultado`);
    expect(pedido.request.method).toBe('POST');
    pedido.flush(RESPUESTA);
    fixture.detectChanges();

    expect(c.pendiente()).toBeNull();
    expect(c.generando()).toBe(false);
    expect(el().textContent).toContain('orden 77');
    expect(el().textContent).toContain('Sueldos');
    expect(el().textContent).toContain('Cuotas');
    expect(el().textContent).toContain('Cuadra');
  });

  // protects=la variante de bienes de uso viaja con guion en la ruta; fails_when=se manda «bienes_uso» u otra forma; no_claim=no prueba el resultado
  it('usa la ruta bienes-uso', () => {
    c.setEjercicio('16');
    c.pedir('bienes-uso');
    c.confirmar();

    http.expectOne(`${CORE}/asientoInflacion/16/bienes-uso`).flush({ ...RESPUESTA, lineas: [] });
    fixture.detectChanges();

    expect(el().textContent).toContain('sin líneas');
  });

  // protects=un error del core (ejercicio bloqueado) se muestra y no deja resultado viejo ni confirmación abierta; fails_when=el error se pierde o queda el asiento anterior en pantalla; no_claim=no cubre otros errores de red
  it('muestra el error del core', () => {
    c.setEjercicio('15');
    c.pedir('resultado');
    c.confirmar();

    http
      .expectOne(`${CORE}/asientoInflacion/15/resultado`)
      .flush({ message: 'El ejercicio 15 está bloqueado' }, { status: 409, statusText: 'Conflict' });
    fixture.detectChanges();

    expect(c.generando()).toBe(false);
    expect(c.pendiente()).toBeNull();
    expect(c.resultado()).toBeNull();
    expect(c.errorMessage()).toContain('bloqueado');
  });

  // protects=mientras se genera no se acepta otro pedido ni otra confirmación; fails_when=salen dos POST; no_claim=no prueba el core
  it('ignora pedidos mientras genera', () => {
    c.setEjercicio('15');
    c.pedir('resultado');
    c.confirmar();
    c.confirmar();
    c.pedir('bienes-uso');

    const pedidos = http.match(() => true);
    expect(pedidos).toHaveLength(1);
    pedidos[0].flush(RESPUESTA);
  });
});