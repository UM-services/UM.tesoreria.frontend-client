import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EjerciciosService, PermisosService } from '@tesoreria/shared-api';
import { Observable, of, Subject, throwError } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EliminarOrdenPagoComponent } from './eliminar-orden-pago';
import {
  EliminarOrdenPagoService,
  OrdenEliminable,
  ResultadoEliminacion,
} from './eliminar-orden-pago.service';

const ANULADA: OrdenEliminable = {
  proveedorMovimientoId: 7,
  prefijo: 2019,
  numeroComprobante: 31,
  fechaComprobante: '2019-05-10T00:00:00Z',
  nombreBeneficiario: 'Proveedor SA',
  concepto: 'Pago anulado',
  importe: 1500,
  fechaAnulacion: '2019-05-11T00:00:00Z',
  motivo: 'ANULADA',
  geograficaId: 1,
  ejercicioBloqueado: false,
};

const OTRA: OrdenEliminable = {
  ...ANULADA,
  proveedorMovimientoId: 8,
  numeroComprobante: 30,
  nombreBeneficiario: 'Otro Proveedor',
  concepto: 'Otro pago anulado',
  importe: 800,
};

function apiMock(ordenes: OrdenEliminable[] = [ANULADA, OTRA]) {
  return {
    candidatas: vi.fn<(id: number) => Observable<OrdenEliminable[]>>(() => of(ordenes)),
    eliminar: vi.fn(),
    eliminarVarias: vi.fn<(id: number, ids: number[]) => Observable<ResultadoEliminacion>>(
      (_id, ids) =>
        of({
          eliminadas: ordenes.filter((o) => ids.includes(o.proveedorMovimientoId)),
          rechazadas: [],
        }),
    ),
  };
}

describe('EliminarOrdenPagoComponent', () => {
  let fixture: ComponentFixture<EliminarOrdenPagoComponent>;
  let componente: EliminarOrdenPagoComponent;
  let api: ReturnType<typeof apiMock>;

  async function crear(ordenes?: OrdenEliminable[], permitido = true) {
    api = apiMock(ordenes);
    await TestBed.configureTestingModule({
      imports: [EliminarOrdenPagoComponent],
      providers: [
        { provide: EliminarOrdenPagoService, useValue: api },
        {
          provide: PermisosService,
          useValue: {
            hasPermisoSignal: vi.fn(() => signal(permitido)),
            hasPermiso: vi.fn(() => permitido),
          },
        },
        {
          provide: EjerciciosService,
          useValue: {
            listado: vi.fn(() =>
              of([
                { ejercicioId: 2018, nombre: 'Ejercicio 2018' },
                { ejercicioId: 2019, nombre: 'Ejercicio 2019' },
              ]),
            ),
          },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(EliminarOrdenPagoComponent);
    componente = fixture.componentInstance;
    fixture.detectChanges();
  }

  const texto = () => fixture.nativeElement.textContent as string;

  afterEach(() => TestBed.resetTestingModule());

  it('arranca en el ejercicio más reciente y revisa las candidatas', async () => {
    await crear();
    expect(componente.ejercicioId()).toBe(2019);

    componente.revisar();
    fixture.detectChanges();

    expect(api.candidatas).toHaveBeenCalledWith(2019);
    expect(texto()).toContain('2019-00000031');
    expect(texto()).toContain('Anulada');
    expect(texto()).not.toContain('Sueldo');
    expect(texto()).toContain('10/05/2019');
    expect(texto()).not.toContain('09/05/2019');
  });

  it('elimina una orden tras la confirmación en pantalla y la saca del listado', async () => {
    await crear();
    componente.revisar();
    componente.pedirConfirmacion([ANULADA]);
    fixture.detectChanges();
    expect(texto()).toContain('Confirmar la eliminación de 1 orden de pago');
    expect(api.eliminarVarias).not.toHaveBeenCalled();

    componente.confirmar();
    fixture.detectChanges();

    expect(api.eliminarVarias).toHaveBeenCalledWith(2019, [7]);
    expect(componente.ordenes().map((o) => o.proveedorMovimientoId)).toEqual([8]);
    expect(texto()).toContain('1 orden eliminada');
  });

  it('no deja cambiar de ejercicio mientras elimina', async () => {
    await crear();
    const enVuelo = new Subject<ResultadoEliminacion>();
    api.eliminarVarias.mockReturnValueOnce(enVuelo);
    componente.revisar();
    componente.pedirConfirmacion([ANULADA]);
    fixture.detectChanges();
    const selector = () =>
      fixture.nativeElement.querySelector('#eop-ejercicio') as HTMLSelectElement;
    expect(selector().disabled).toBe(false);

    componente.confirmar();
    fixture.detectChanges();
    expect(selector().disabled).toBe(true);

    enVuelo.next({ eliminadas: [ANULADA], rechazadas: [] });
    enVuelo.complete();
    fixture.detectChanges();
    expect(selector().disabled).toBe(false);
  });

  it('el borrado masivo muestra las eliminadas y las rechazadas con su motivo', async () => {
    await crear();
    componente.revisar();
    api.eliminarVarias.mockReturnValueOnce(
      of({
        eliminadas: [ANULADA],
        rechazadas: [
          {
            proveedorMovimientoId: 8,
            codigo: 'EJERCICIO_BLOQUEADO',
            mensaje: 'El ejercicio 2018 está bloqueado',
          },
        ],
      }),
    );
    componente.alternarTodas();
    expect(componente.seleccionadas()).toHaveLength(2);
    componente.pedirConfirmacion(componente.seleccionadas());
    componente.confirmar();
    fixture.detectChanges();

    expect(api.eliminarVarias).toHaveBeenCalledWith(2019, [7, 8]);
    expect(componente.ordenes().map((o) => o.proveedorMovimientoId)).toEqual([8]);
    expect(texto()).toContain('1 orden rechazada');
    expect(texto()).toContain('2019-00000030: El ejercicio 2018 está bloqueado');
  });

  it('con el ejercicio bloqueado no ofrece eliminar', async () => {
    await crear([{ ...ANULADA, ejercicioBloqueado: true }]);
    componente.revisar();
    fixture.detectChanges();

    expect(componente.bloqueado()).toBe(true);
    expect(texto()).toContain('El ejercicio está bloqueado');
    expect(fixture.nativeElement.querySelector('#eop-eliminar-todas')).toBeNull();
    expect(texto()).not.toContain('Eliminar todas');
  });

  it('no deja seleccionar ni eliminar una orden de ejercicio bloqueado', async () => {
    const bloqueada = { ...OTRA, ejercicioBloqueado: true };
    await crear([ANULADA, bloqueada]);
    componente.revisar();
    fixture.detectChanges();

    const casillas = Array.from(
      fixture.nativeElement.querySelectorAll('tbody input[type="checkbox"]'),
    ) as HTMLInputElement[];
    expect(casillas.map((c) => c.disabled)).toEqual([false, true]);
    expect(componente.seleccionables()).toEqual([ANULADA]);

    componente.alternar(bloqueada);
    expect(componente.seleccion().size).toBe(0);
    componente.alternarTodas();
    expect(Array.from(componente.seleccion())).toEqual([7]);

    componente.pedirConfirmacion([ANULADA, bloqueada]);
    expect(componente.confirmacion()?.ordenes).toEqual([ANULADA]);
    componente.cancelarConfirmacion();
    componente.pedirConfirmacion([bloqueada]);
    expect(componente.confirmacion()).toBeNull();
  });

  it('sin el permiso no ofrece botones ni casillas', async () => {
    await crear(undefined, false);
    componente.revisar();
    fixture.detectChanges();

    expect(texto()).not.toContain('Eliminar todas');
    expect(fixture.nativeElement.querySelector('input[type="checkbox"]')).toBeNull();
  });

  it('muestra el error del core si falla la revisión', async () => {
    await crear();
    api.candidatas.mockReturnValueOnce(
      throwError(() => new HttpErrorResponse({ status: 403, error: { message: 'Sin alcance' } })),
    );
    componente.revisar();
    fixture.detectChanges();

    expect(componente.errorMessage()).not.toBe('');
  });

  it('descarta la respuesta de una revisión vieja', async () => {
    await crear();
    const { Subject } = await import('rxjs');
    const vieja = new Subject<OrdenEliminable[]>();
    api.candidatas.mockReturnValueOnce(vieja);
    componente.revisar();
    api.candidatas.mockReturnValueOnce(of([OTRA]));
    componente.revisar();
    vieja.next([ANULADA]);

    expect(componente.ordenes()).toEqual([OTRA]);
  });
});
