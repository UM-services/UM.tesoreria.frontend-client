import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { API_URL, AuthService, LoginResponse } from '@tesoreria/shared-api';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  armarFilas,
  AsignacionCuentasComponent,
  facultadesUnicas,
  tiposUnicos,
} from './asignacion-cuentas';
import {
  LECTURA_TIMEOUT_MS,
  LectivoTotal,
  LectivoTotalImputacion,
  ProductoTipoChequera,
} from './asignacion-cuentas.service';

const CORE = 'http://localhost/api/core';

const total = (productoId: number): LectivoTotal => ({
  lectivoTotalId: 100 + productoId,
  facultadId: 2,
  lectivoId: 26,
  tipoChequeraId: 7,
  productoId,
});

const producto = (productoId: number, nombre: string): ProductoTipoChequera => ({
  lectivototalId: 100 + productoId,
  productoId,
  nombre,
  facultadId: 2,
  lectivoId: 26,
  tipochequeraId: 7,
});

const imputacion = (
  productoId: number,
  numeroCuenta: number | null,
  id = 500 + productoId,
  nombreCuenta: string | null = 'Aranceles',
): LectivoTotalImputacion => ({
  lectivoTotalImputacionId: id,
  facultadId: 2,
  lectivoId: 26,
  tipoChequeraId: 7,
  productoId,
  numeroCuenta,
  cuenta:
    numeroCuenta !== null && nombreCuenta !== null ? { numeroCuenta, nombre: nombreCuenta } : null,
});

describe('armarFilas', () => {
  // protects=la grilla sale de lectivototal: todos los productos, ordenados por código, aunque las asignaciones vengan en otro orden o falten; fails_when=se omite un producto sin fila o se cruza por posición; no_claim=no prueba la pantalla
  it('muestra todos los productos y cruza por producto, no por orden', () => {
    const filas = armarFilas(
      [total(3), total(1), total(2)],
      [producto(1, 'Matrícula'), producto(2, 'Cuota'), producto(3, 'Examen')],
      [imputacion(3, 40101), imputacion(1, 40102)],
    );
    expect(filas.map((f) => [f.productoId, f.estado, f.numeroCuenta])).toEqual([
      [1, 'asignada', 40102],
      [2, 'sin-cuenta', null],
      [3, 'asignada', 40101],
    ]);
    expect(filas[0].nombre).toBe('Matrícula');
    expect(filas[0].nombreCuenta).toBe('Aranceles');
  });

  // protects=una fila con cuenta nula cuenta como faltante pero conserva su ID para reemplazarla con PUT; fails_when=se pierde el ID y se haría un alta duplicada; no_claim=no prueba el guardado
  it('cuenta nula es sin cuenta y conserva la fila', () => {
    const [fila] = armarFilas([total(1)], [producto(1, 'Matrícula')], [imputacion(1, null, 900)]);
    expect(fila.estado).toBe('sin-cuenta');
    expect(fila.imputacion?.lectivoTotalImputacionId).toBe(900);
    expect(fila.editable).toBe(true);
  });

  // protects=cuenta inexistente, asignación duplicada o producto fuera del tipo quedan «a revisar»; fails_when=se elige la primera duplicada o se edita un producto que el tipo no tiene; no_claim=no resuelve el origen del dato
  it('marca para revisar los casos que no se pueden resolver solos', () => {
    const filas = armarFilas(
      [total(1), total(2), total(3)],
      [producto(1, 'Matrícula'), producto(2, 'Cuota')],
      [imputacion(1, 99999, 501, null), imputacion(2, 40101, 502), imputacion(2, 40102, 503)],
    );
    expect(filas.map((f) => [f.estado, f.editable])).toEqual([
      ['revisar', true],
      ['revisar', false],
      ['revisar', false],
    ]);
    expect(filas[2].nombre).toBe('Producto 3');
  });

  // protects=la vista trae una fila por sede: facultades y tipos se muestran una vez y por nombre; fails_when=la misma facultad aparece repetida; no_claim=no prueba el backend
  it('no repite facultades ni tipos de distintas sedes', () => {
    expect(
      facultadesUnicas([
        { facultadId: 2, nombre: 'Ingeniería', geograficaId: 1 },
        { facultadId: 1, nombre: 'Ciencias Económicas', geograficaId: 1 },
        { facultadId: 2, nombre: 'Ingeniería', geograficaId: 2 },
      ]).map((f) => f.facultadId),
    ).toEqual([1, 2]);
    expect(
      tiposUnicos([
        { tipoChequeraId: 9, nombre: 'Grado', geograficaId: 1 },
        { tipoChequeraId: 9, nombre: 'Grado', geograficaId: 1 },
        { tipoChequeraId: 4, nombre: 'Curso', geograficaId: 2 },
      ]).map((t) => t.tipoChequeraId),
    ).toEqual([4, 9]);
  });
});

describe('AsignacionCuentasComponent', () => {
  let fixture: ComponentFixture<AsignacionCuentasComponent>;
  let c: AsignacionCuentasComponent;
  let http: HttpTestingController;
  let auth: AuthService;

  const el = () => fixture.nativeElement as HTMLElement;
  const select = (id: string) => el().querySelector(`#${id}`) as HTMLSelectElement;
  const boton = (texto: RegExp) =>
    Array.from(el().querySelectorAll('button')).find((b) =>
      texto.test(b.textContent ?? ''),
    ) as HTMLButtonElement;
  const usuario = (geograficaId: number | null): LoginResponse =>
    ({
      token: 't',
      userId: 8,
      nombre: 'Operador',
      sede: 'Mendoza',
      geograficaId,
    }) as LoginResponse;
  const elegir = (id: string, valor: string) => {
    const s = select(id);
    s.value = valor;
    s.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  };
  const responderGrilla = (imputaciones: LectivoTotalImputacion[]) => {
    http.expectOne(`${CORE}/lectivototal/tipo/2/26/7`).flush([total(1), total(2)]);
    http
      .expectOne(`${CORE}/producto/bytipochequera/2/26/7`)
      .flush([producto(1, 'Matrícula'), producto(2, 'Cuota')]);
    http.expectOne(`${CORE}/lectivototalimputacion/tipo/2/26/7`).flush(imputaciones);
    fixture.detectChanges();
  };

  /** Abre la pantalla y llega a la grilla de facultad 2, lectivo 26, tipo 7. */
  const hastaGrilla = (imputaciones: LectivoTotalImputacion[] = [imputacion(1, 40102)]) => {
    http.expectOne(`${CORE}/lectivo/reverse`).flush([
      { lectivoId: 26, nombre: '2026' },
      { lectivoId: 25, nombre: '2025' },
    ]);
    fixture.detectChanges();
    http.expectOne(`${CORE}/facultad/disenho/26/0`).flush([
      { facultadId: 2, nombre: 'Ingeniería', geograficaId: 1 },
      { facultadId: 2, nombre: 'Ingeniería', geograficaId: 2 },
    ]);
    fixture.detectChanges();
    elegir('asig-facultad', '2');
    http
      .expectOne(`${CORE}/tipochequeralectivosede/disenho/2/26/0`)
      .flush([{ tipoChequeraId: 7, nombre: 'Grado', geograficaId: 1, sede: 'Mendoza' }]);
    fixture.detectChanges();
    elegir('asig-tipo', '7');
    responderGrilla(imputaciones);
  };

  const iniciar = (geograficaId: number | null = 1) => {
    auth = TestBed.inject(AuthService);
    auth.currentUserSignal.set(usuario(geograficaId));
    fixture = TestBed.createComponent(AsignacionCuentasComponent);
    c = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: `${CORE}/auth` },
      ],
    });
  });

  afterEach(() => {
    http.verify();
    vi.useRealTimers();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  // protects=la grilla muestra el estado una sola vez y con el mismo lenguaje: «—» en Cuenta cuando falta, y badges de color que no se parten para Con cuenta y Sin cuenta; fails_when=«Sin cuenta» aparece dos veces en la fila o «Con cuenta» queda como texto plano; no_claim=no mide el render en un navegador real
  it('la grilla muestra el estado una vez y con badges del mismo lenguaje', () => {
    iniciar();
    hastaGrilla();
    const filas = Array.from(el().querySelectorAll('tbody tr'));
    const [conCuenta, sinCuenta] = filas.map((tr) => Array.from(tr.querySelectorAll('td')));
    expect(conCuenta[1].textContent?.trim()).toBe('40102 - Aranceles');
    expect(sinCuenta[1].querySelector('[aria-hidden="true"]')?.textContent).toBe('—');
    expect(sinCuenta[1].textContent).toContain('Sin cuenta');
    const badgeCon = conCuenta[2].querySelector('.um-badge') as HTMLElement;
    const badgeSin = sinCuenta[2].querySelector('.um-badge') as HTMLElement;
    expect(badgeCon.textContent?.trim()).toBe('Con cuenta');
    expect(badgeCon.classList).toContain('bg-green-100');
    expect(badgeSin.classList).toContain('bg-red-100');
    for (const badge of [badgeCon, badgeSin]) {
      expect(badge.classList).toContain('whitespace-nowrap');
    }
  });

  // protects=contrato de catálogos: lectivo, facultad y tipo son <select> con opciones del core, pedidas con geográfica 0 como Gestión; fails_when=se vuelve a un input numérico, se usa la sede del usuario o se repiten facultades; no_claim=no prueba el backend real
  it('los catálogos son selects alimentados por el core con todas las sedes', () => {
    iniciar();
    hastaGrilla();
    expect(select('asig-lectivo').tagName).toBe('SELECT');
    expect(select('asig-lectivo').value).toBe('26');
    expect(Array.from(select('asig-lectivo').options).map((o) => o.text)).toEqual([
      'Elegí un lectivo',
      '2026',
      '2025',
    ]);
    expect(Array.from(select('asig-facultad').options).map((o) => o.value)).toEqual(['', '2']);
    expect(Array.from(select('asig-tipo').options).map((o) => o.text)).toContain('Grado · Mendoza');
    expect(el().querySelectorAll('input[type=number]').length).toBe(0);
    const filas = el().querySelectorAll('tbody tr');
    expect(filas.length).toBe(2);
    expect(filas[0].textContent).toContain('40102 - Aranceles');
    expect(filas[1].textContent).toContain('Sin cuenta');
    expect(el().textContent).toContain('Sin cuenta: 1');
  });

  // protects=si falla una de las tres lecturas no se muestra grilla parcial y se puede reintentar; fails_when=aparecen productos sin cuentas como si faltaran; no_claim=no prueba 401/403 del interceptor
  it('error en una lista: sin grilla parcial y con reintento', () => {
    iniciar();
    http.expectOne(`${CORE}/lectivo/reverse`).flush([{ lectivoId: 26, nombre: '2026' }]);
    http
      .expectOne(`${CORE}/facultad/disenho/26/0`)
      .flush([{ facultadId: 2, nombre: 'Ingeniería' }]);
    fixture.detectChanges();
    elegir('asig-facultad', '2');
    http
      .expectOne(`${CORE}/tipochequeralectivosede/disenho/2/26/0`)
      .flush([{ tipoChequeraId: 7, nombre: 'Grado' }]);
    fixture.detectChanges();
    elegir('asig-tipo', '7');
    http.expectOne(`${CORE}/lectivototal/tipo/2/26/7`).flush([total(1)]);
    http.expectOne(`${CORE}/producto/bytipochequera/2/26/7`).flush([producto(1, 'Matrícula')]);
    http
      .expectOne(`${CORE}/lectivototalimputacion/tipo/2/26/7`)
      .flush({ message: 'falló' }, { status: 500, statusText: 'Error' });
    fixture.detectChanges();
    expect(el().querySelector('tbody')).toBeNull();
    expect(el().textContent).toContain('falló');
    boton(/Reintentar/).click();
    responderGrilla([]);
    expect(el().querySelectorAll('tbody tr').length).toBe(2);
  });

  // protects=alta como el escritorio: relee el producto, 404 → POST con la clave y la cuenta, y recarga; fails_when=se guarda sin confirmar, se manda ID o sede, o no se recarga; no_claim=no prueba la persistencia real
  it('asigna una cuenta a un producto sin fila con POST tras confirmar', () => {
    iniciar();
    hastaGrilla();
    boton(/^\s*Asignar\s*$/).click();
    fixture.detectChanges();
    expect(boton(/^\s*Guardar\s*$/).disabled).toBe(true);
    c.elegirCuenta({ numeroCuenta: 40103, nombre: 'Cuotas', cuentaContableId: 3 });
    fixture.detectChanges();
    expect(c.hayCambiosSinGuardar()).toBe(true);
    boton(/^\s*Guardar\s*$/).click();
    fixture.detectChanges();
    expect(el().textContent).toContain('Cuenta anterior: Sin cuenta');
    expect(el().textContent).toContain('Vale para todas las sedes');
    http.expectNone(`${CORE}/lectivototalimputacion/`);
    boton(/Confirmar asignación/).click();
    http
      .expectOne(`${CORE}/lectivototalimputacion/producto/2/26/7/2`)
      .flush(null, { status: 404, statusText: 'Not Found' });
    const post = http.expectOne({ method: 'POST', url: `${CORE}/lectivototalimputacion/` });
    expect(post.request.body).toEqual({
      facultadId: 2,
      lectivoId: 26,
      tipoChequeraId: 7,
      productoId: 2,
      numeroCuenta: 40103,
    });
    post.flush(imputacion(2, 40103, 777, null));
    responderGrilla([imputacion(1, 40102), imputacion(2, 40103, 777, 'Cuotas')]);
    expect(el().textContent).toContain('Se asignó la cuenta 40103 al producto Cuota.');
    expect(el().querySelectorAll('tbody tr')[1].textContent).toContain('40103 - Cuotas');
    expect(c.hayCambiosSinGuardar()).toBe(false);
  });

  // protects=reemplazo sobre la misma fila con PUT y el ID coincidente; fails_when=un reemplazo se convierte en alta o se cambia el ID; no_claim=no cierra la carrera entre lectura y escritura
  it('reemplaza la cuenta con PUT sobre la fila existente', () => {
    iniciar();
    hastaGrilla();
    boton(/^\s*Cambiar\s*$/).click();
    c.elegirCuenta({ numeroCuenta: 40109, nombre: 'Otra', cuentaContableId: 9 });
    fixture.detectChanges();
    boton(/^\s*Guardar\s*$/).click();
    fixture.detectChanges();
    expect(el().textContent).toContain('Cuenta anterior: 40102 - Aranceles');
    boton(/Confirmar asignación/).click();
    http.expectOne(`${CORE}/lectivototalimputacion/producto/2/26/7/1`).flush(imputacion(1, 40102));
    const put = http.expectOne({ method: 'PUT', url: `${CORE}/lectivototalimputacion/501` });
    expect(put.request.body).toEqual({
      lectivoTotalImputacionId: 501,
      facultadId: 2,
      lectivoId: 26,
      tipoChequeraId: 7,
      productoId: 1,
      numeroCuenta: 40109,
    });
    put.flush(imputacion(1, 40109));
    responderGrilla([imputacion(1, 40109, 501, 'Otra')]);
    expect(el().textContent).toContain('Se asignó la cuenta 40109');
  });

  // protects=si otro usuario cambió la asignación entre la carga y la confirmación no se escribe y se recarga; fails_when=se pisa el cambio ajeno; no_claim=no detecta un cambio posterior a la relectura
  it('no escribe si la asignación cambió mientras se editaba', () => {
    iniciar();
    hastaGrilla();
    boton(/^\s*Asignar\s*$/).click();
    c.elegirCuenta({ numeroCuenta: 40103, nombre: 'Cuotas', cuentaContableId: 3 });
    c.pedirConfirmacion();
    fixture.detectChanges();
    boton(/Confirmar asignación/).click();
    http
      .expectOne(`${CORE}/lectivototalimputacion/producto/2/26/7/2`)
      .flush(imputacion(2, 40199, 880));
    http.expectNone({ method: 'POST', url: `${CORE}/lectivototalimputacion/` });
    responderGrilla([imputacion(1, 40102), imputacion(2, 40199, 880)]);
    expect(el().textContent).toContain('cambió mientras la editabas');
  });

  // protects=después de guardar se relee la lista y se compara la cuenta del producto; fails_when=se anuncia éxito aunque la relectura muestre otra cuenta; no_claim=no identifica quién la cambió
  it('relee después de guardar y no anuncia éxito si la cuenta leída es otra', () => {
    iniciar();
    hastaGrilla();
    boton(/^\s*Asignar\s*$/).click();
    c.elegirCuenta({ numeroCuenta: 40103, nombre: 'Cuotas', cuentaContableId: 3 });
    c.pedirConfirmacion();
    c.confirmar();
    http
      .expectOne(`${CORE}/lectivototalimputacion/producto/2/26/7/2`)
      .flush(null, { status: 404, statusText: 'Not Found' });
    http
      .expectOne({ method: 'POST', url: `${CORE}/lectivototalimputacion/` })
      .flush(imputacion(2, 40103, 777, null));
    responderGrilla([imputacion(1, 40102), imputacion(2, 40188, 777)]);
    expect(c.successMessage()).toBe('');
    expect(el().textContent).toContain('la lista recargada muestra otra cuenta');
  });

  // protects=un error al guardar no se reintenta solo y la lista se relee para verificar; fails_when=se reenvía la escritura o se informa éxito; no_claim=no distingue timeout de 5xx
  it('error al guardar: recarga sin reintentar', () => {
    iniciar();
    hastaGrilla();
    boton(/^\s*Asignar\s*$/).click();
    c.elegirCuenta({ numeroCuenta: 40103, nombre: 'Cuotas', cuentaContableId: 3 });
    c.pedirConfirmacion();
    c.confirmar();
    c.confirmar();
    http
      .expectOne(`${CORE}/lectivototalimputacion/producto/2/26/7/2`)
      .flush(null, { status: 404, statusText: 'Not Found' });
    http
      .expectOne({ method: 'POST', url: `${CORE}/lectivototalimputacion/` })
      .flush({ message: 'Duplicate entry' }, { status: 500, statusText: 'Error' });
    responderGrilla([imputacion(1, 40102)]);
    expect(el().textContent).toContain('Duplicate entry');
    expect(el().textContent).toContain('verificá la cuenta del producto');
  });

  // protects=cambiar de combo con una cuenta elegida pide el descarte en la pantalla, sin diálogo del navegador; «Seguir editando» deja combo y cuenta y no lee nada; fails_when=se pierde la edición sin aviso, se usa window.confirm o se dispara otra lectura; no_claim=no prueba la guard de salida del router
  it('seguir editando restituye el combo sin leer ni usar el diálogo del navegador', () => {
    iniciar();
    hastaGrilla();
    boton(/^\s*Asignar\s*$/).click();
    c.elegirCuenta({ numeroCuenta: 40103, nombre: 'Cuotas', cuentaContableId: 3 });
    fixture.detectChanges();
    const confirm = vi.spyOn(globalThis, 'confirm');
    elegir('asig-lectivo', '');
    expect(confirm).not.toHaveBeenCalled();
    expect(select('asig-lectivo').value).toBe('26');
    expect(el().textContent).toContain('Hay una cuenta elegida sin guardar. ¿Descartarla?');
    expect(boton(/Seguir editando/).classList).toContain('um-btn-primary');
    expect(boton(/Descartar y seguir/).classList).toContain('um-btn-secondary');
    expect(document.activeElement).toBe(boton(/Seguir editando/));
    boton(/Seguir editando/).click();
    fixture.detectChanges();
    expect(el().textContent).not.toContain('¿Descartarla?');
    expect(document.activeElement?.id).toBe('asig-editor-titulo');
    expect(c.lectivoId()).toBe(26);
    expect(c.tipoChequeraId()).toBe(7);
    expect(c.cuentaNueva()?.numeroCuenta).toBe(40103);
  });

  // protects=confirmar el descarte en la pantalla aplica el combo pedido y suelta la cuenta elegida; fails_when=el combo no cambia o la cuenta queda pendiente; no_claim=no prueba otra fila
  it('descartar y seguir aplica el combo y suelta la cuenta', () => {
    iniciar();
    hastaGrilla();
    boton(/^\s*Asignar\s*$/).click();
    c.elegirCuenta({ numeroCuenta: 40103, nombre: 'Cuotas', cuentaContableId: 3 });
    fixture.detectChanges();
    elegir('asig-lectivo', '25');
    expect(c.lectivoId()).toBe(26);
    boton(/Descartar y seguir/).click();
    fixture.detectChanges();
    http.expectOne(`${CORE}/facultad/disenho/25/0`).flush([]);
    fixture.detectChanges();
    expect(c.lectivoId()).toBe(25);
    expect(c.cuentaNueva()).toBeNull();
    expect(c.seleccionada()).toBeNull();
    expect(document.activeElement).toBe(select('asig-lectivo'));
    expect(el().textContent).not.toContain('¿Descartarla?');
  });

  // protects=si el core no responde (base caída) la facultad deja de decir «Cargando…» al vencer el tope y ofrece Reintentar, que vuelve a pedir; fails_when=el combo queda deshabilitado y cargando hasta que corte el gateway; no_claim=no mide el tope del gateway real
  it('una lectura de facultades sin respuesta cae en error con Reintentar', () => {
    vi.useFakeTimers();
    iniciar();
    http.expectOne(`${CORE}/lectivo/reverse`).flush([{ lectivoId: 26, nombre: '2026' }]);
    fixture.detectChanges();
    const colgada = http.expectOne(`${CORE}/facultad/disenho/26/0`);
    vi.advanceTimersByTime(LECTURA_TIMEOUT_MS - 1);
    fixture.detectChanges();
    expect(c.estadoFacultades()).toBe('cargando');
    vi.advanceTimersByTime(1);
    fixture.detectChanges();
    expect(colgada.cancelled).toBe(true);
    expect(c.estadoFacultades()).toBe('error');
    expect(el().textContent).toContain('No se pudieron leer las facultades.');
    boton(/Reintentar/).click();
    fixture.detectChanges();
    http
      .expectOne(`${CORE}/facultad/disenho/26/0`)
      .flush([{ facultadId: 2, nombre: 'Ingeniería', geograficaId: 1 }]);
    fixture.detectChanges();
    expect(c.estadoFacultades()).toBe('listo');
    expect(select('asig-facultad').disabled).toBe(false);
  });

  // protects=la grilla tampoco queda cargando si el core no responde: corta al tope con error y Reintentar; fails_when=«Cargando productos y cuentas…» queda sin fin; no_claim=no prueba la escritura, que no tiene tope
  it('una lectura de la grilla sin respuesta cae en error con Reintentar', () => {
    iniciar();
    http.expectOne(`${CORE}/lectivo/reverse`).flush([{ lectivoId: 26, nombre: '2026' }]);
    fixture.detectChanges();
    http
      .expectOne(`${CORE}/facultad/disenho/26/0`)
      .flush([{ facultadId: 2, nombre: 'Ingeniería', geograficaId: 1 }]);
    fixture.detectChanges();
    elegir('asig-facultad', '2');
    http
      .expectOne(`${CORE}/tipochequeralectivosede/disenho/2/26/0`)
      .flush([{ tipoChequeraId: 7, nombre: 'Grado', geograficaId: 1, sede: 'Mendoza' }]);
    fixture.detectChanges();
    vi.useFakeTimers();
    elegir('asig-tipo', '7');
    http.expectOne(`${CORE}/lectivototal/tipo/2/26/7`);
    http.expectOne(`${CORE}/producto/bytipochequera/2/26/7`);
    http.expectOne(`${CORE}/lectivototalimputacion/tipo/2/26/7`);
    vi.advanceTimersByTime(LECTURA_TIMEOUT_MS);
    fixture.detectChanges();
    expect(c.estadoGrilla()).toBe('error');
    expect(el().textContent).toContain('No se pudieron leer los productos y sus cuentas');
    boton(/Reintentar/).click();
    fixture.detectChanges();
    responderGrilla([imputacion(1, 40102)]);
    expect(c.estadoGrilla()).toBe('listo');
  });

  // protects=abrir el editor desde la fila lleva el foco a su título para seguir con teclado; fails_when=el foco queda en la fila, después del editor; no_claim=no prueba lector de pantalla
  it('abrir el editor enfoca su título', () => {
    iniciar();
    hastaGrilla();
    boton(/^\s*Asignar\s*$/).click();
    fixture.detectChanges();
    expect(document.activeElement?.id).toBe('asig-editor-titulo');
  });

  // protects=volver a pulsar la acción de la fila en edición no borra la cuenta elegida; fails_when=se pierde la selección sin aviso; no_claim=no prueba otra fila
  it('reabrir la misma fila conserva la cuenta elegida', () => {
    iniciar();
    hastaGrilla();
    boton(/^\s*Asignar\s*$/).click();
    c.elegirCuenta({ numeroCuenta: 40103, nombre: 'Cuotas', cuentaContableId: 3 });
    c.editar(c.filas()[1]);
    expect(c.cuentaNueva()?.numeroCuenta).toBe(40103);
  });

  // protects=volver a «Elegí un lectivo» cancela la lectura de facultades en curso; fails_when=la respuesta tardía repuebla facultades sin lectivo; no_claim=no prueba la cancelación en el servidor
  it('limpiar el lectivo descarta la lectura de facultades pendiente', () => {
    iniciar();
    http.expectOne(`${CORE}/lectivo/reverse`).flush([{ lectivoId: 26, nombre: '2026' }]);
    fixture.detectChanges();
    const pendiente = http.expectOne(`${CORE}/facultad/disenho/26/0`);
    elegir('asig-lectivo', '');
    expect(pendiente.cancelled).toBe(true);
    expect(c.lectivoId()).toBeNull();
    expect(c.facultades()).toEqual([]);
  });

  // protects=si el perfil pasa a sede mientras se relee el producto no se escribe; fails_when=se emite POST/PUT con un perfil ya de sede; no_claim=no prueba la revalidación de /me
  it('no escribe si el perfil dejó de ser Central antes de escribir', () => {
    iniciar();
    hastaGrilla();
    boton(/^\s*Asignar\s*$/).click();
    c.elegirCuenta({ numeroCuenta: 40103, nombre: 'Cuotas', cuentaContableId: 3 });
    c.pedirConfirmacion();
    c.confirmar();
    const relectura = http.expectOne(`${CORE}/lectivototalimputacion/producto/2/26/7/2`);
    auth.currentUserSignal.set(usuario(5));
    relectura.flush(null, { status: 404, statusText: 'Not Found' });
    http.expectNone({ method: 'POST', url: `${CORE}/lectivototalimputacion/` });
    expect(c.errorEdicion()).toContain('Sólo los usuarios de Central');
    expect(c.guardando()).toBe(false);
  });

  // protects=si la recarga posterior al guardado falla, el éxito no se anuncia y Reintentar todavía verifica la cuenta; fails_when=queda «Se asignó» con una lista que muestra otra cuenta; no_claim=no prueba timeouts
  it('la verificación del guardado sobrevive a una recarga fallida', () => {
    iniciar();
    hastaGrilla();
    boton(/^\s*Asignar\s*$/).click();
    c.elegirCuenta({ numeroCuenta: 40103, nombre: 'Cuotas', cuentaContableId: 3 });
    c.pedirConfirmacion();
    c.confirmar();
    http
      .expectOne(`${CORE}/lectivototalimputacion/producto/2/26/7/2`)
      .flush(null, { status: 404, statusText: 'Not Found' });
    http
      .expectOne({ method: 'POST', url: `${CORE}/lectivototalimputacion/` })
      .flush(imputacion(2, 40103, 777, null));
    http.expectOne(`${CORE}/lectivototal/tipo/2/26/7`).flush([total(1), total(2)]);
    http
      .expectOne(`${CORE}/producto/bytipochequera/2/26/7`)
      .flush([producto(1, 'Matrícula'), producto(2, 'Cuota')]);
    http
      .expectOne(`${CORE}/lectivototalimputacion/tipo/2/26/7`)
      .flush({ message: 'caído' }, { status: 503, statusText: 'Unavailable' });
    fixture.detectChanges();
    expect(c.successMessage()).toBe('');
    expect(el().textContent).toContain('falta verificarlo');
    boton(/Reintentar/).click();
    responderGrilla([imputacion(1, 40102), imputacion(2, 40188, 777)]);
    expect(c.successMessage()).toBe('');
    expect(el().textContent).toContain('la lista recargada muestra otra cuenta');
  });

  // protects=una cuenta del buscador sin número válido no se acepta ni habilita Guardar; fails_when=se envía numeroCuenta null o 0; no_claim=no prueba el buscador
  it('rechaza una cuenta sin número válido', () => {
    iniciar();
    hastaGrilla();
    boton(/^\s*Asignar\s*$/).click();
    c.elegirCuenta({
      numeroCuenta: null as unknown as number,
      nombre: 'Rota',
      cuentaContableId: 1,
    });
    c.elegirCuenta({ numeroCuenta: 0, nombre: 'Cero', cuentaContableId: 2 });
    expect(c.cuentaNueva()).toBeNull();
    expect(c.puedeGuardar()).toBe(false);
    expect(c.errorEdicion()).toContain('número válido');
  });

  // protects=un usuario de sede no tiene acciones aunque llegue a la pantalla y no puede guardar; fails_when=aparece Asignar o se escribe con geográfica > 1; no_claim=la ruta la cubre usuarioCentralGuard
  it('sin acciones ni guardado para un usuario de sede', () => {
    iniciar(5);
    hastaGrilla();
    expect(boton(/^\s*(Asignar|Cambiar)\s*$/)).toBeUndefined();
    c.editar(c.filas()[1]);
    expect(c.seleccionada()).toBeNull();
  });

  // protects=si la última revalidación de /me falló, la geográfica guardada no habilita acciones ni escritura; fails_when=se guarda con un perfil sin verificar; no_claim=la guard la cubre module-access.guard.spec
  it('sin acciones ni guardado con el perfil sin verificar', () => {
    iniciar();
    hastaGrilla();
    boton(/^\s*Asignar\s*$/).click();
    c.elegirCuenta({ numeroCuenta: 40103, nombre: 'Cuotas', cuentaContableId: 3 });
    c.pedirConfirmacion();
    auth.perfilSinVerificar.set(8);
    fixture.detectChanges();
    expect(c.esCentral()).toBe(false);
    expect(boton(/^\s*(Asignar|Cambiar)\s*$/)).toBeUndefined();
    c.confirmar();
    http.expectNone(`${CORE}/lectivototalimputacion/producto/2/26/7/2`);
    expect(c.errorEdicion()).toContain('Sólo los usuarios de Central');
  });

  // protects=un descarte pendiente hacia otra fila no abre su editor si el perfil dejó de estar verificado mientras tanto; fails_when=se abre el editor de otra fila para un perfil sin verificar; no_claim=la escritura la bloquean los controles previos
  it('confirmar el descarte no abre otra fila si el perfil dejó de estar verificado', () => {
    iniciar();
    hastaGrilla();
    boton(/^\s*Asignar\s*$/).click();
    c.elegirCuenta({ numeroCuenta: 40103, nombre: 'Cuotas', cuentaContableId: 3 });
    c.editar(c.filas()[0]);
    expect(c.pidiendoDescarte()).toBe(true);
    auth.perfilSinVerificar.set(8);
    c.confirmarDescarte();
    expect(c.seleccionada()?.productoId).toBe(2);
  });

  // protects=con la sesión cerrada (401) la guard de salida no retiene la navegación al login; fails_when=aparece el confirm al vencer la sesión; no_claim=no prueba el interceptor
  it('sin sesión no retiene la salida', () => {
    iniciar();
    hastaGrilla();
    boton(/^\s*Asignar\s*$/).click();
    c.elegirCuenta({ numeroCuenta: 40103, nombre: 'Cuotas', cuentaContableId: 3 });
    expect(c.hayCambiosSinGuardar()).toBe(true);
    auth.currentUserSignal.set(null);
    expect(c.hayCambiosSinGuardar()).toBe(false);
  });
});
