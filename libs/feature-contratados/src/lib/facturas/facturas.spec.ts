import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_URL, HABERES_API_URL } from '@tesoreria/shared-api';
import { beforeEach, describe, expect, it } from 'vitest';
import { FacturasComponent } from './facturas';

/**
 * Contrato de la pantalla de facturas: el tipo de comprobante es un `<select>` alimentado por
 * el catálogo de comprobantes de factura (tipo transacción 3) y no un valor hardcodeado.
 */
describe('FacturasComponent', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [FacturasComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: '/api/tesoreria/core/auth' },
        { provide: HABERES_API_URL, useValue: '/api/haberes/core' },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  it('carga los tipos de factura desde el catálogo en el select', () => {
    const fixture = TestBed.createComponent(FacturasComponent);
    fixture.componentInstance.persona.set({
      uniqueId: 1,
      personaId: '100',
      documentoId: 1,
      apellido: 'Pérez',
      nombre: 'Ana',
    });
    fixture.componentInstance.contrato.set({
      contratoId: 7,
      personaId: '100',
      documentoId: 1,
      desde: '2026-12-01T00:00:00Z',
      hasta: '2027-02-01T00:00:00Z',
      facultadId: 1,
      geograficaId: 2,
      planId: null,
      materiaId: null,
      cargoMateriaId: null,
      primerVencimiento: null,
      cargo: 'Cargo',
      montoFijo: 1000,
      canonMensual: 1000,
      canonMensualSinAjuste: 1000,
      canonMensualLetras: '',
      canonTotal: 3000,
      canonTotalLetras: '',
      meses: 3,
      mesesLetras: '',
      ajuste: 0,
    });
    fixture.detectChanges();

    const request = http.expectOne('/api/tesoreria/core/comprobante/tipoTransaccion/3');
    expect(request.request.method).toBe('GET');
    request.flush([
      { comprobanteId: 4, descripcion: 'Factura A', tipoTransaccionId: 3, ordenPago: 0 },
      { comprobanteId: 5, descripcion: 'Factura B', tipoTransaccionId: 3, ordenPago: 0 },
    ]);
    fixture.detectChanges();

    const select = fixture.nativeElement.querySelector('#facturaComprobante') as HTMLSelectElement;
    expect(select.tagName).toBe('SELECT');
    expect(select.options.length).toBe(2);
    expect(select.options[1].textContent).toContain('Factura B');
  });
});
