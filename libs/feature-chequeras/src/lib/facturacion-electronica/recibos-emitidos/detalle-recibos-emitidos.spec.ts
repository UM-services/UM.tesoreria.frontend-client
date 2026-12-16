import { HttpErrorResponse, HttpHeaders, HttpResponse } from '@angular/common/http';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FacturacionElectronicaService } from '../data-access/facturacion-electronica.service';
import { DetalleRecibosEmitidosComponent } from './detalle-recibos-emitidos';
import { descargarBlob } from '../../cobranzas/shared/descarga-archivo';

vi.mock('../../cobranzas/shared/descarga-archivo', () => ({ descargarBlob: vi.fn() }));

describe('DetalleRecibosEmitidosComponent', () => {
  let servicio: { generarRecibosEmitidos: ReturnType<typeof vi.fn> };
  let componente: DetalleRecibosEmitidosComponent;

  const crear = () => {
    TestBed.configureTestingModule({
      imports: [DetalleRecibosEmitidosComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: FacturacionElectronicaService, useValue: servicio },
      ],
    });
    componente = TestBed.createComponent(DetalleRecibosEmitidosComponent).componentInstance;
  };

  beforeEach(() => {
    servicio = { generarRecibosEmitidos: vi.fn() };
    vi.mocked(descargarBlob).mockReset();
  });

  it('inicializa Desde y Hasta con la fecha de hoy y copia Desde a Hasta con >', () => {
    crear();
    const hoy = new Date().toISOString().slice(0, 10);
    expect(componente.fechaDesde()).toBe(hoy);
    expect(componente.fechaHasta()).toBe(hoy);

    componente.fechaDesde.set('2026-12-01');
    componente.duplicarDesde();
    expect(componente.fechaHasta()).toBe('2026-12-01');
  });

  it('descarga la planilla con POST y abre el archivo', () => {
    const body = new Blob(['xlsx']);
    servicio.generarRecibosEmitidos.mockReturnValue(
      of(
        new HttpResponse({
          body,
          headers: new HttpHeaders({
            'Content-Disposition': 'attachment; filename="recibos-emitidos.xlsx"',
          }),
          status: 200,
        }),
      ),
    );
    crear();
    componente.fechaDesde.set('2026-12-01');
    componente.fechaHasta.set('2026-12-15');

    componente.descargar();

    expect(servicio.generarRecibosEmitidos).toHaveBeenCalledWith('2026-12-01', '2026-12-15');
    expect(componente.descargando()).toBe(false);
    expect(descargarBlob).toHaveBeenCalledWith(
      body,
      'recibos-emitidos-2026-12-01-2026-12-15.xlsx',
      'attachment; filename="recibos-emitidos.xlsx"',
    );
  });

  it('muestra error, rehabilita y no descarga si falla', () => {
    servicio.generarRecibosEmitidos.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 403 })),
    );
    crear();

    componente.descargar();

    expect(componente.error()).toContain('No tiene permisos');
    expect(componente.descargando()).toBe(false);
    expect(descargarBlob).not.toHaveBeenCalled();
  });
});
