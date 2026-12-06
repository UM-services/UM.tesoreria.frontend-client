import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_URL } from '@tesoreria/shared-api';
import { beforeEach, describe, expect, it } from 'vitest';
import { Contrato } from '../models/contratados.models';
import { FacturasComponent } from './facturas';

function contrato(contratoId: number, desde: string, hasta: string): Contrato {
  return {
    contratoId,
    personaId: '100',
    documentoId: 1,
    desde: `${desde}T00:00:00Z`,
    hasta: `${hasta}T00:00:00Z`,
    facultadId: 1,
    geograficaId: 2,
    planId: null,
    materiaId: null,
    cargoMateriaId: null,
    primerVencimiento: null,
    cargo: 'Docente',
    montoFijo: 1000,
    canonMensual: 1000,
    canonMensualSinAjuste: 1000,
    canonMensualLetras: '',
    canonTotal: 3000,
    canonTotalLetras: '',
    meses: 3,
    mesesLetras: '',
    ajuste: 0,
  };
}

/**
 * Contrato de la pantalla de facturas: identifica a la persona por número de documento y
 * CUIT (no por legajo), ofrece búsqueda exacta por documento, y lista los contratos apilados
 * para elegir uno.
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
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  function catalogos(): void {
    http
      .expectOne('/api/tesoreria/core/facultad/')
      .flush([{ facultadId: 1, nombre: 'Ingeniería' }]);
    http
      .expectOne('/api/tesoreria/core/geografica/')
      .flush([{ geograficaId: 2, nombre: 'Central' }]);
  }

  it('carga los tipos de factura desde el catálogo en el select', () => {
    const fixture = TestBed.createComponent(FacturasComponent);
    fixture.componentInstance.persona.set({
      uniqueId: 1,
      personaId: '100',
      documentoId: 1,
      apellido: 'Pérez',
      nombre: 'Ana',
      cuit: '27100123453',
    });
    fixture.componentInstance.contrato.set(contrato(7, '2026-12-01', '2027-02-01'));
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

  it('ofrece la búsqueda exacta por documento', () => {
    const fixture = TestBed.createComponent(FacturasComponent);
    fixture.detectChanges();

    const campo = fixture.nativeElement.querySelector('#facturasDocumento') as HTMLInputElement;
    expect(campo).not.toBeNull();
    expect(campo.getAttribute('placeholder')).toContain('documento');
  });

  it('muestra el documento y el CUIT de la persona, sin legajo', () => {
    const fixture = TestBed.createComponent(FacturasComponent);
    fixture.componentInstance.persona.set({
      uniqueId: 1,
      personaId: '100',
      documentoId: 1,
      apellido: 'Pérez',
      nombre: 'Ana',
      cuit: '27100123453',
    });
    fixture.detectChanges();

    http.expectOne('/api/tesoreria/core/comprobante/tipoTransaccion/3').flush([]);
    catalogos();
    fixture.detectChanges();

    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('Pérez, Ana');
    expect(texto).toContain('Documento');
    expect(texto).toContain('100');
    expect(texto).toContain('CUIT');
    expect(texto).toContain('27100123453');
    expect(texto.toLowerCase()).not.toContain('legajo');
  });

  it('lista los contratos uno debajo del otro y selecciona el elegido', () => {
    const fixture = TestBed.createComponent(FacturasComponent);
    fixture.componentInstance.persona.set({
      uniqueId: 1,
      personaId: '100',
      documentoId: 1,
      apellido: 'Pérez',
      nombre: 'Ana',
      cuit: '27100123453',
    });
    fixture.componentInstance.contratos.set([
      contrato(7, '2020-01-01', '2020-12-31'),
      contrato(8, '2099-01-01', '2099-12-31'),
    ]);
    fixture.detectChanges();

    http.expectOne('/api/tesoreria/core/comprobante/tipoTransaccion/3').flush([]);
    catalogos();
    fixture.detectChanges();

    const filas = fixture.nativeElement.querySelectorAll('[data-contrato-id]');
    expect(filas.length).toBe(2);
    expect(filas[0].textContent).toContain('Finalizado');
    expect(filas[1].textContent).toContain('Próximo');
    expect(filas[0].textContent).toContain('Ingeniería');
    expect(filas[0].textContent).toContain('Central');

    const radios = fixture.nativeElement.querySelectorAll(
      'input[type=radio][name=contratoFactura]',
    ) as NodeListOf<HTMLInputElement>;
    radios[1].dispatchEvent(new Event('change'));

    http.expectOne('/api/tesoreria/core/contratoperiodo/contrato/8').flush([]);
    http.expectOne('/api/tesoreria/core/contratofactura/contrato/8').flush([]);

    expect(fixture.componentInstance.contrato()?.contratoId).toBe(8);
    fixture.detectChanges();
    expect(radios[1].checked).toBe(true);
  });
});
