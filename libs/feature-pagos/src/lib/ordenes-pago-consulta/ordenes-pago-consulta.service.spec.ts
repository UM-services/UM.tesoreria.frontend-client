import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_URL } from '@tesoreria/shared-api';
import { beforeEach, describe, expect, it } from 'vitest';
import { OrdenesPagoConsultaService } from './ordenes-pago-consulta.service';

describe('OrdenesPagoConsultaService', () => {
  let service: OrdenesPagoConsultaService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: '/api/tesoreria/core/auth' },
      ],
    });
    service = TestBed.inject(OrdenesPagoConsultaService);
    http = TestBed.inject(HttpTestingController);
  });

  it('busca con POST /pagos/ordenPago/search y manda los filtros en el cuerpo', () => {
    service.buscar({ ejercicioId: 2025, proveedorId: 8, texto: 'luz' }).subscribe();

    const request = http.expectOne('/api/tesoreria/core/pagos/ordenPago/search');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ ejercicioId: 2025, proveedorId: 8, texto: 'luz' });
    request.flush([]);
  });

  it('edita beneficiario y concepto con PUT /pagos/ordenPago/{id}/datos', () => {
    service.actualizarDatos(10, { nombreBeneficiario: 'Nuevo', concepto: 'Otro' }).subscribe();

    const request = http.expectOne('/api/tesoreria/core/pagos/ordenPago/10/datos');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ nombreBeneficiario: 'Nuevo', concepto: 'Otro' });
    request.flush({});
  });
});
