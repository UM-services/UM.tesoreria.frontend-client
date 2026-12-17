import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_URL } from '@tesoreria/shared-api';
import { beforeEach, describe, expect, it } from 'vitest';
import { FacturacionElectronicaService } from './facturacion-electronica.service';
import { ChequeraSerieFacturacion } from '../models/facturacion-electronica.models';

const serie: ChequeraSerieFacturacion = {
  chequeraId: 55,
  facultadId: 1,
  tipoChequeraId: 2,
  chequeraSerieId: 100,
  personaId: 1001,
  documentoId: 2,
  lectivoId: 37,
};

describe('FacturacionElectronicaService', () => {
  let service: FacturacionElectronicaService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: '/api/tesoreria/core/auth' },
      ],
    });
    service = TestBed.inject(FacturacionElectronicaService);
    http = TestBed.inject(HttpTestingController);
  });

  it('carga catálogos y domicilio desde core', () => {
    service.lectivos().subscribe();
    http.expectOne('/api/tesoreria/core/lectivo/reverse').flush([]);

    service.documentos().subscribe();
    http.expectOne('/api/tesoreria/core/documento/').flush([]);

    service.domicilio('1001', 2).subscribe();
    http
      .expectOne('/api/tesoreria/core/domicilio/unique/1001/2')
      .flush({ emailPersonal: 'a@b.com', emailInstitucional: '' });
  });

  it('consulta detalle, delegación y envío en el slice nuevo', () => {
    service.detalle(serie).subscribe();
    const detalle = http.expectOne(
      '/api/tesoreria/core/chequera/facturacionElectronica/1/2/100',
    );
    expect(detalle.request.method).toBe('GET');
    detalle.flush({ delegacion: null, recibos: [], pagos: [] });

    service
      .guardarDelegacion(serie, {
        cuit: '20123456789',
        razonSocial: 'Razón',
        domicilio: 'Domicilio',
        email: '',
        condicionIva: 'Exento',
      })
      .subscribe();
    const guardar = http.expectOne(
      '/api/tesoreria/core/chequera/facturacionElectronica/1/2/100/delegacion',
    );
    expect(guardar.request.method).toBe('PUT');
    expect(guardar.request.body).toEqual({
      cuit: '20123456789',
      razonSocial: 'Razón',
      domicilio: 'Domicilio',
      email: '',
      condicionIva: 'Exento',
    });
    guardar.flush({});

    service.eliminarDelegacion(serie).subscribe();
    const eliminar = http.expectOne(
      '/api/tesoreria/core/chequera/facturacionElectronica/1/2/100/delegacion',
    );
    expect(eliminar.request.method).toBe('DELETE');
    eliminar.flush(null);

    service.enviarRecibo(12).subscribe();
    const enviar = http.expectOne(
      '/api/tesoreria/core/chequera/facturacionElectronica/envio/12/reenviar',
    );
    expect(enviar.request.method).toBe('POST');
    expect(enviar.request.body).toEqual({});
    enviar.flush({ mensaje: 'Reenvío encolado' });

    service.resumenEnvios().subscribe();
    const resumen = http.expectOne(
      '/api/tesoreria/core/chequera/facturacionElectronica/envio/resumen',
    );
    expect(resumen.request.method).toBe('GET');
    resumen.flush({
      total: 1,
      pendientes: 0,
      enviando: 0,
      enviadas: 1,
      errorTransitorio: 0,
      errorDefinitivo: 0,
      prioritarios: 0,
      pendienteMasAntiguo: null,
      proximoIntento: null,
      ultimoEnviadoAt: null,
      ultimoError: null,
      ultimosErrores: [],
    });
  });

  it('descarga PDF del recibo desde sender y planilla por POST', () => {
    service.pdfRecibo(12).subscribe();
    const pdf = http.expectOne('/api/tesoreria/sender/recibo/pdf/12');
    expect(pdf.request.method).toBe('GET');
    pdf.flush(new Blob(['pdf']));

    service.generarRecibosEmitidos('2026-12-01', '2026-12-15').subscribe();
    const planilla = http.expectOne(
      '/api/tesoreria/core/chequera/facturacionElectronica/recibos-emitidos',
    );
    expect(planilla.request.method).toBe('POST');
    expect(planilla.request.body).toEqual({
      fechaDesde: '2026-12-01',
      fechaHasta: '2026-12-15',
    });
    planilla.flush(new Blob(['xlsx']));
  });

  it('convierte 400/404 de búsquedas en resultados nulos', () => {
    let pago: unknown = 'sin-cargar';
    service.pagoPorMercadoPago('MP-404').subscribe((value) => (pago = value));
    http
      .expectOne('/api/tesoreria/core/chequeraPago/search/id/mercado/pago/MP-404')
      .flush({ message: 'no existe' }, { status: 404, statusText: 'Not Found' });
    expect(pago).toBeNull();

    let baja: unknown = 'sin-cargar';
    service.baja(serie).subscribe((value) => (baja = value));
    http
      .expectOne('/api/tesoreria/core/baja/unique/1/2/100')
      .flush({ message: 'sin baja' }, { status: 400, statusText: 'Bad Request' });
    expect(baja).toBeNull();
  });

  it('valida email contra el endpoint existente', () => {
    service.validarEmail('ana@example.com').subscribe();
    const request = http.expectOne('/api/tesoreria/core/tool/mailvalidate');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(['ana@example.com']);
    request.flush(true);
  });
});
