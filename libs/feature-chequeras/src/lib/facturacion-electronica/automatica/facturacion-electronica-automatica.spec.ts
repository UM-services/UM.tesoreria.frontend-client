import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PermisosService } from '@tesoreria/shared-api';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FacturacionElectronicaService } from '../data-access/facturacion-electronica.service';
import { FacturacionElectronicaAutomaticaComponent } from './facturacion-electronica-automatica';

const trabajo = {
  trabajoId: 1,
  chequeraPagoId: 10,
  estado: 'REQUIERE_REVISION' as const,
  intentos: 1,
  proximoIntento: null,
  leaseHasta: null,
  heartbeat: null,
  facturacionElectronicaId: null,
  ultimoErrorCodigo: 'TIMEOUT_AFIP',
  ultimoErrorMensaje: 'Read timed out',
  creado: '2026-12-15T12:00:00Z',
  actualizado: '2026-12-15T12:00:00Z',
  emitido: null,
};

describe('FacturacionElectronicaAutomaticaComponent', () => {
  let servicio: Record<string, ReturnType<typeof vi.fn>>;
  let componente: FacturacionElectronicaAutomaticaComponent;

  const crear = (conTemplate = false) => {
    TestBed.configureTestingModule({
      imports: [FacturacionElectronicaAutomaticaComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: FacturacionElectronicaService, useValue: servicio },
        { provide: PermisosService, useValue: { hasPermiso: () => true } },
      ],
    });
    if (!conTemplate) {
      TestBed.overrideComponent(FacturacionElectronicaAutomaticaComponent, { set: { template: '' } });
    }
    const fixture = TestBed.createComponent(FacturacionElectronicaAutomaticaComponent);
    componente = fixture.componentInstance;
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    servicio = {
      estadoAutomatica: vi.fn().mockReturnValue(
        of({
          total: 2,
          pendientes: 1,
          enProceso: 0,
          emitidas: 1,
          errorTransitorio: 0,
          rechazadas: 0,
          requiereRevision: 0,
          ultimoEmitido: '2026-12-15T02:00:00Z',
        }),
      ),
      trabajosAutomatica: vi.fn().mockReturnValue(
        of({ trabajos: [trabajo], page: 0, size: 20, totalElements: 1, totalPages: 1 }),
      ),
      procesarAutomatica: vi.fn().mockReturnValue(
        of({ procesados: 2, emitidas: 1, rechazadas: 0, transitorias: 0, revision: 1, omitidas: 0, circuitOpen: false }),
      ),
      reintentarTrabajo: vi.fn().mockReturnValue(of({ ...trabajo, estado: 'PENDIENTE', intentos: 0 })),
      reconciliarTrabajo: vi.fn().mockReturnValue(of({ ...trabajo, estado: 'EMITIDA', facturacionElectronicaId: 9 })),
      backfillAutomatica: vi.fn().mockReturnValue(of({ encolados: 3 })),
    };
  });

  it('carga resumen y trabajos al iniciar', () => {
    crear();
    expect(servicio['estadoAutomatica']).toHaveBeenCalledTimes(1);
    expect(servicio['trabajosAutomatica']).toHaveBeenCalledWith({ estado: undefined, page: 0, size: 20 });
    expect(componente.resumen()?.pendientes).toBe(1);
    expect(componente.trabajos()[0].trabajoId).toBe(1);
  });

  it('filtra por estado y vuelve a página 0', () => {
    crear();
    componente.page.set(2);
    componente.cambiarEstado('RECHAZADA');
    expect(servicio['trabajosAutomatica']).toHaveBeenLastCalledWith({
      estado: 'RECHAZADA',
      page: 0,
      size: 20,
    });
  });

  it('procesa ahora y recarga estado y trabajos', () => {
    crear();
    componente.procesarAhora();
    expect(servicio['procesarAutomatica']).toHaveBeenCalledWith();
    expect(componente.resultado()?.emitidas).toBe(1);
    expect(componente.aviso()).toContain('Procesados 2');
    expect(servicio['estadoAutomatica']).toHaveBeenCalledTimes(2);
  });

  it('reintenta y reconcilia trabajos', () => {
    crear();
    componente.reintentar(trabajo);
    expect(servicio['reintentarTrabajo']).toHaveBeenCalledWith(1);
    expect(componente.aviso()).toContain('Pendiente');

    componente.reconciliar(trabajo);
    expect(servicio['reconciliarTrabajo']).toHaveBeenCalledWith(1);
    expect(componente.aviso()).toContain('Emitida');
    expect(servicio['estadoAutomatica']).toHaveBeenCalledTimes(3);
  });

  it('muestra error si reconciliar deja el trabajo en revisión', () => {
    servicio['reconciliarTrabajo'].mockReturnValue(
      of({ ...trabajo, ultimoErrorCodigo: 'RECONCILIACION_NO_ENCONTRADO', ultimoErrorMensaje: '602' }),
    );
    crear();
    componente.reconciliar(trabajo);
    expect(componente.error()).toContain('602');
  });

  it('valida rango de backfill y encola cuando es correcto', () => {
    crear();
    componente.fechaDesde.set('2026-12-15');
    componente.fechaHasta.set('2026-12-01');
    componente.backfill();
    expect(servicio['backfillAutomatica']).not.toHaveBeenCalled();
    expect(componente.error()).toContain('fecha hasta');

    componente.fechaDesde.set('2026-12-01');
    componente.fechaHasta.set('2026-12-15');
    componente.limite.set(100);
    componente.backfill();
    expect(servicio['backfillAutomatica']).toHaveBeenCalledWith({
      fechaDesde: '2026-12-01',
      fechaHasta: '2026-12-15',
      limite: 100,
    });
    expect(componente.aviso()).toContain('3');
  });

  it('informa errores HTTP del backend', () => {
    servicio['procesarAutomatica'].mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 400, error: { message: 'Sin permiso' } })),
    );
    crear();
    componente.procesarAhora();
    expect(componente.error()).toBe('Sin permiso');
    expect(componente.procesando()).toBe(false);
  });
});
