import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { API_URL, EjerciciosService, PermisosService } from '@tesoreria/shared-api';
import { Observable, of, Subject, throwError } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OrdenesPagoConsultaComponent } from './ordenes-pago-consulta';
import {
  OrdenesPagoConsultaService,
  OrdenPagoDatos,
  OrdenPagoFiltro,
  OrdenPagoResumen,
} from './ordenes-pago-consulta.service';

const VIGENTE: OrdenPagoResumen = {
  proveedorMovimientoId: 101,
  prefijo: 2025,
  numeroComprobante: 12,
  proveedorId: 3,
  proveedor: 'Luz del Sur SA',
  nombreBeneficiario: 'Luz del Sur SA',
  concepto: 'Pago de luz',
  fechaComprobante: '2025-03-04T00:00:00Z',
  importe: 1500,
  fechaAnulacion: null,
  anulada: false,
  geograficaId: 1,
};

const ANULADA: OrdenPagoResumen = {
  ...VIGENTE,
  proveedorMovimientoId: 100,
  numeroComprobante: 11,
  proveedorId: null,
  proveedor: null,
  nombreBeneficiario: 'Personal',
  concepto: 'Sueldos marzo',
  importe: 900,
  fechaAnulacion: '2025-03-11T00:00:00Z',
  anulada: true,
};

function apiMock() {
  return {
    buscar: vi.fn<(filtro: OrdenPagoFiltro) => Observable<OrdenPagoResumen[]>>(() =>
      of([VIGENTE, ANULADA]),
    ),
    actualizarDatos: vi.fn<(id: number, datos: OrdenPagoDatos) => Observable<OrdenPagoResumen>>(
      (id, datos) => of({ ...VIGENTE, proveedorMovimientoId: id, ...datos }),
    ),
  };
}

describe('OrdenesPagoConsultaComponent', () => {
  let fixture: ComponentFixture<OrdenesPagoConsultaComponent>;
  let componente: OrdenesPagoConsultaComponent;
  let api: ReturnType<typeof apiMock>;
  const anioActual = new Date().getFullYear();

  async function crear(
    permisosConcedidos: string[] = [
      'pagos.orden_pago.editar',
      'pagos.orden_pago.anular',
      'pagos.traza.consultar',
    ],
  ) {
    api = apiMock();
    const permisos = {
      hasPermiso: vi.fn((clave: string) => permisosConcedidos.includes(clave)),
      hasPermisoSignal: vi.fn((clave: string) => signal(permisosConcedidos.includes(clave))),
    };
    const ejercicios = {
      listado: vi.fn(() =>
        of([
          { ejercicioId: anioActual - 1, nombre: `Ejercicio ${anioActual - 1}` },
          { ejercicioId: anioActual, nombre: `Ejercicio ${anioActual}` },
        ]),
      ),
    };
    await TestBed.configureTestingModule({
      imports: [OrdenesPagoConsultaComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: API_URL, useValue: '/api/tesoreria/core/auth' },
        { provide: PermisosService, useValue: permisos },
        { provide: EjerciciosService, useValue: ejercicios },
        { provide: OrdenesPagoConsultaService, useValue: api },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(OrdenesPagoConsultaComponent);
    componente = fixture.componentInstance;
    fixture.detectChanges();
    return fixture;
  }

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('el ejercicio es un select alimentado por el catálogo y arranca en el ejercicio actual', async () => {
    await crear();

    const select = fixture.nativeElement.querySelector('#op-ejercicio') as HTMLSelectElement;
    expect(select.tagName).toBe('SELECT');
    expect(Array.from(select.options).map((option) => option.value)).toEqual([
      String(anioActual),
      String(anioActual - 1),
    ]);
    expect(api.buscar).toHaveBeenCalledWith(
      expect.objectContaining({ ejercicioId: anioActual, proveedorId: null }),
    );
  });

  it('muestra las órdenes con número, estado y beneficiario', async () => {
    await crear();

    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('2025-00000012');
    expect(texto).toContain('Anulada');
    expect(texto).toContain('Vigente');
    expect(texto).toContain('Personal');
    expect(componente.cantidadAnuladas()).toBe(1);
    expect(componente.totalVigentes()).toBe(1500);
  });

  it('manda los filtros de proveedor, fechas, cheque y texto', async () => {
    await crear();
    componente.onProveedorSelected({
      proveedorId: 3,
      razonSocial: 'Luz del Sur SA',
      cuit: '30',
      numeroCuenta: 1,
    });
    componente.setDesde('2025-03-01');
    componente.setHasta('2025-03-31');
    componente.setNumeroValor('55a6');
    componente.setTexto('  luz ');
    componente.buscar();

    expect(api.buscar).toHaveBeenLastCalledWith({
      ejercicioId: anioActual,
      proveedorId: 3,
      desde: '2025-03-01',
      hasta: '2025-03-31',
      numeroValor: 556,
      texto: 'luz',
    });
  });

  it('no busca si desde es posterior a hasta', async () => {
    await crear();
    api.buscar.mockClear();
    componente.setDesde('2025-04-01');
    componente.setHasta('2025-03-01');
    componente.buscar();

    expect(api.buscar).not.toHaveBeenCalled();
    expect(componente.errorMessage()).toContain('posterior');
  });

  it('descarta la respuesta de una búsqueda vieja cuando hay una nueva', async () => {
    await crear();
    const vieja = new Subject<OrdenPagoResumen[]>();
    api.buscar.mockReturnValueOnce(vieja);
    componente.buscar();
    api.buscar.mockReturnValueOnce(of([ANULADA]));
    componente.buscar();
    vieja.next([VIGENTE]);

    expect(componente.ordenes()).toEqual([ANULADA]);
  });

  it('edita beneficiario y concepto y actualiza la fila', async () => {
    await crear();
    componente.abrirEdicion(VIGENTE);
    fixture.detectChanges();
    componente.setEdicionBeneficiario('  Edenor ');
    componente.setEdicionConcepto('Pago de luz marzo');
    componente.guardarEdicion();
    fixture.detectChanges();

    expect(api.actualizarDatos).toHaveBeenCalledWith(101, {
      nombreBeneficiario: 'Edenor',
      concepto: 'Pago de luz marzo',
    });
    expect(componente.ordenes()[0].nombreBeneficiario).toBe('Edenor');
    expect(componente.edicion()).toBeNull();
    expect(componente.successMessage()).toContain('2025-00000012');
  });

  it('abre el editor en una fila contigua a la orden elegida', async () => {
    await crear();
    componente.abrirEdicion(ANULADA);
    fixture.detectChanges();

    const filas = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('table tbody tr'),
    );
    const editor = filas.findIndex((fila) => fila.querySelector('#op-edicion-beneficiario'));
    expect(editor).toBe(2);
    expect(filas[editor - 1].textContent).toContain('2025-00000011');
    expect(
      (fixture.nativeElement as HTMLElement).querySelectorAll('#op-edicion-beneficiario'),
    ).toHaveLength(1);
  });

  it('muestra la emisión como fecha de calendario sin corrimiento de zona', async () => {
    await crear();

    expect(componente.emision({ ...VIGENTE, fechaComprobante: '2025-03-04T00:00:00Z' })).toBe(
      '2025-03-04T00:00:00',
    );
    expect(componente.emision({ ...VIGENTE, fechaComprobante: null })).toBeNull();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('04/03/2025');
  });

  it('muestra Cargando en vez del conteo anterior mientras busca', async () => {
    await crear();
    const nueva = new Subject<OrdenPagoResumen[]>();
    api.buscar.mockReturnValueOnce(nueva);
    componente.buscar();
    fixture.detectChanges();

    const texto = (fixture.nativeElement as HTMLElement).textContent as string;
    expect(texto).toContain('Cargando…');
    expect(texto).not.toContain('órdenes (');
  });

  it('no guarda una edición vacía o demasiado larga', async () => {
    await crear();
    componente.abrirEdicion(VIGENTE);
    componente.setEdicionBeneficiario(' ');
    expect(componente.edicionValida()).toBe(false);
    componente.setEdicionBeneficiario('x'.repeat(129));
    expect(componente.edicionValida()).toBe(false);
    componente.guardarEdicion();

    expect(api.actualizarDatos).not.toHaveBeenCalled();
  });

  it('muestra el error del core si la edición se rechaza', async () => {
    await crear();
    api.actualizarDatos.mockReturnValueOnce(
      throwError(
        () => new HttpErrorResponse({ status: 403, error: { message: 'Sólo usuarios centrales' } }),
      ),
    );
    componente.abrirEdicion(VIGENTE);
    componente.guardarEdicion();

    expect(componente.errorMessage()).toBe('Sólo usuarios centrales');
    expect(componente.edicion()).not.toBeNull();
  });

  it('sin permiso de edición no ofrece Editar', async () => {
    await crear(['pagos.traza.consultar']);

    const botones = Array.from(fixture.nativeElement.querySelectorAll('button')).map((boton) =>
      (boton as HTMLButtonElement).textContent?.trim(),
    );
    expect(botones).not.toContain('Editar');
    expect(botones).not.toContain('Anular');
    expect(botones).toContain('Traza');
  });

  it('Traza y Anular navegan con el id de la orden', async () => {
    await crear();
    const router = TestBed.inject(Router);
    const navegar = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    componente.verTraza(VIGENTE);
    componente.anular(VIGENTE);

    expect(navegar).toHaveBeenCalledWith(['/traza-contable'], { queryParams: { id: 101 } });
    expect(navegar).toHaveBeenCalledWith(['/anulaciones'], { queryParams: { id: 101 } });
  });
});
