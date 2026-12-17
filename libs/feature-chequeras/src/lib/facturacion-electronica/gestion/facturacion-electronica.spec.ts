import {
  HttpErrorResponse,
  HttpHeaders,
  HttpResponse,
  provideHttpClient,
} from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PermisosService } from '@tesoreria/shared-api';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FacturacionElectronicaService } from '../data-access/facturacion-electronica.service';
import { FacturacionElectronicaComponent } from './facturacion-electronica';
import { descargarBlob } from '../../cobranzas/shared/descarga-archivo';
import { ChequeraSerieFacturacion, DelegacionFacturacionElectronica } from '../models/facturacion-electronica.models';

vi.mock('../../cobranzas/shared/descarga-archivo', () => ({ descargarBlob: vi.fn() }));

const serie: ChequeraSerieFacturacion = {
  chequeraId: 55,
  facultadId: 1,
  tipoChequeraId: 2,
  chequeraSerieId: 100,
  personaId: 1001,
  documentoId: 2,
  lectivoId: 37,
  facultad: { nombre: 'Ingeniería' },
  tipoChequera: { nombre: 'Cuota' },
  arancelTipo: { descripcion: 'Arancel completo' },
  geografica: { nombre: 'Centro' },
};

const persona = {
  uniqueId: 1,
  personaId: '1001',
  documentoId: 2,
  apellido: 'Pérez',
  nombre: 'Ana',
  cuit: '',
};

const delegacion: DelegacionFacturacionElectronica = {
  chequeraFacturacionElectronicaId: 9,
  chequeraId: 55,
  cuit: '20123456789',
  razonSocial: 'Razón',
  domicilio: 'Domicilio',
  email: 'ana@example.com',
  condicionIva: 'Exento',
};

const resumenEnvio = {
  total: 3,
  pendientes: 1,
  enviando: 0,
  enviadas: 1,
  errorTransitorio: 0,
  errorDefinitivo: 1,
  prioritarios: 0,
  pendienteMasAntiguo: {
    facturacionElectronicaId: 12,
    estado: 'PENDIENTE' as const,
    intentos: 0,
    proximoIntento: null,
    leaseHasta: null,
    prioridad: 0,
    errorCodigo: null,
    errorMensaje: null,
    enviadoAt: null,
    created: '2026-12-15T00:00:00Z',
    updated: '2026-12-15T00:00:00Z',
  },
  proximoIntento: null,
  ultimoEnviadoAt: '2026-12-15T12:00:00Z',
  ultimoError: {
    facturacionElectronicaId: 13,
    estado: 'ERROR_DEFINITIVO' as const,
    intentos: 1,
    proximoIntento: null,
    leaseHasta: null,
    prioridad: 0,
    errorCodigo: 'SIN_EMAIL',
    errorMensaje: 'Sin e-mails para ENVIAR',
    enviadoAt: null,
    created: '2026-12-15T00:00:00Z',
    updated: '2026-12-15T00:00:00Z',
  },
  ultimosErrores: [
    {
      facturacionElectronicaId: 13,
      estado: 'ERROR_DEFINITIVO' as const,
      intentos: 1,
      proximoIntento: null,
      leaseHasta: null,
      prioridad: 0,
      errorCodigo: 'SIN_EMAIL',
      errorMensaje: 'Sin e-mails para ENVIAR',
      enviadoAt: null,
      created: '2026-12-15T00:00:00Z',
      updated: '2026-12-15T00:00:00Z',
    },
  ],
};

const detalle = {
  delegacion,
  recibos: [
    {
      facturacionElectronicaId: 12,
      chequeraPagoId: 7,
      comprobanteId: 3,
      numeroComprobante: 1000,
      comprobante: { descripcion: 'Factura C' },
      apellido: 'Pérez',
      nombre: 'Ana',
      cuit: '20123456789',
      condicionIva: 'Consumidor Final',
      importe: 1500.5,
      cae: '123',
      fechaRecibo: '2026-12-15T00:00:00Z',
      estadoEnvio: 'ENVIADA' as const,
      intentosEnvio: 1,
      proximoIntentoEnvio: null,
      enviadoAt: '2026-12-15T12:00:00Z',
      errorEnvioCodigo: null,
      errorEnvioMensaje: null,
      actualizadoEnvio: '2026-12-15T12:00:00Z',
    },
  ],
  pagos: [
    {
      chequeraPagoId: 7,
      alternativaId: 1,
      fecha: '2026-12-10T00:00:00Z',
      importe: 1500.5,
      idMercadoPago: 'MP-1',
      producto: { nombre: 'Arancel' },
      tipoPago: { nombre: 'MercadoPago' },
      chequeraCuota: {
        mes: 3,
        anho: 2026,
        vencimiento1: '2026-12-15T00:00:00Z',
        importe1: 1500.5,
      },
    },
  ],
};

describe('FacturacionElectronicaComponent', () => {
  let servicio: Record<string, ReturnType<typeof vi.fn>>;
  let componente: FacturacionElectronicaComponent;

  const crear = (conTemplate = false) => {
    TestBed.configureTestingModule({
      imports: [FacturacionElectronicaComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: FacturacionElectronicaService, useValue: servicio },
        { provide: PermisosService, useValue: { hasPermiso: () => true } },
      ],
    });
    if (!conTemplate) {
      TestBed.overrideComponent(FacturacionElectronicaComponent, { set: { template: '' } });
    }
    const fixture = TestBed.createComponent(FacturacionElectronicaComponent);
    componente = fixture.componentInstance;
    return fixture;
  };

  beforeEach(() => {
    servicio = {
      lectivos: vi.fn().mockReturnValue(of([{ lectivoId: 37, nombre: '2026' }])),
      documentos: vi.fn().mockReturnValue(of([{ documentoId: 2, nombre: 'DNI' }])),
      domicilio: vi
        .fn()
        .mockReturnValue(of({ emailPersonal: 'ana@example.com', emailInstitucional: '' })),
      seriesPorPersonaLectivo: vi.fn().mockReturnValue(of([serie])),
      seriePorNumero: vi.fn().mockReturnValue(of(serie)),
      baja: vi.fn().mockReturnValue(of(null)),
      pagoPorMercadoPago: vi.fn().mockReturnValue(of(null)),
      detalle: vi.fn().mockReturnValue(of(detalle)),
      guardarDelegacion: vi.fn().mockReturnValue(of(delegacion)),
      eliminarDelegacion: vi.fn().mockReturnValue(of(undefined)),
      enviarRecibo: vi.fn().mockReturnValue(of({ mensaje: 'Reenvío encolado' })),
      resumenEnvios: vi.fn().mockReturnValue(of(resumenEnvio)),
      pdfRecibo: vi.fn(),
      personaPorDocumento: vi.fn().mockReturnValue(of(persona)),
      validarEmail: vi.fn().mockReturnValue(of(true)),
      generarRecibosEmitidos: vi.fn(),
    };
    vi.mocked(descargarBlob).mockReset();
  });

  it('carga catálogos de lectivo y documento y usa selects en la plantilla', () => {
    const fixture = crear(true);
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;
    expect(servicio['lectivos']).toHaveBeenCalled();
    expect(servicio['documentos']).toHaveBeenCalled();
    const lectivo = elemento.querySelector('[data-testid="lectivo"]');
    expect(lectivo?.tagName).toBe('SELECT');
    expect(lectivo?.querySelectorAll('option').length).toBeGreaterThan(0);
    expect(elemento.querySelector('ui-persona-exacta')).not.toBeNull();
    expect(elemento.querySelector('ui-buscador-persona')).not.toBeNull();
  });

  it('elegir persona carga domicilio, chequeras y griegas de baja', () => {
    crear();
    componente.elegirPersona(persona);

    expect(servicio['domicilio']).toHaveBeenCalledWith(1001, 2);
    expect(servicio['seriesPorPersonaLectivo']).toHaveBeenCalledWith('1001', 2, 37);
    expect(servicio['baja']).toHaveBeenCalledWith(serie);
    expect(componente.series()).toEqual([{ serie, baja: null }]);
    expect(componente.mailPersonal()).toBe('ana@example.com');
    expect(componente.documentoNombre()).toBe('DNI');
  });

  it('formatea las fechas como día calendario UTC sin corrimiento horario', () => {
    crear();

    expect(componente.fecha('2026-12-15T00:00:00Z')).toBe('15/12/2026');
    expect(componente.fecha('2002-12-20T00:00:00Z')).toBe('20/12/2002');
    expect(componente.fecha('2026-12-15T00:00:00+0000')).toBe('15/12/2026');
    expect(componente.fecha(null)).toBe('');
  });

  it('seleccionar chequera carga delegación, recibos y pagos', () => {
    crear();
    componente.seleccionarChequera(serie);

    expect(servicio['detalle']).toHaveBeenCalledWith(serie);
    expect(componente.delegacion()).toEqual(delegacion);
    expect(componente.cuit()).toBe('20123456789');
    expect(componente.recibos()).toHaveLength(1);
    expect(componente.pagos()).toHaveLength(1);
    expect(componente.tieneFactura(7)).toBe(true);
    expect(componente.tieneFactura(8)).toBe(false);
  });

  it('busca por número, carga la persona y auto-selecciona la chequera', () => {
    crear();
    componente.numero.set('1/2/100');

    componente.buscarPorNumero();

    expect(servicio['seriePorNumero']).toHaveBeenCalledWith(1, 2, 100);
    expect(servicio['personaPorDocumento']).toHaveBeenCalledWith('1001');
    expect(servicio['seriesPorPersonaLectivo']).toHaveBeenCalledWith('1001', 2, 37);
    expect(servicio['detalle']).toHaveBeenCalledWith(serie);
    expect(componente.persona()).toEqual(persona);
    expect(componente.seleccionada()).toEqual(serie);
  });

  it('ignora número con formato inválido y muestra error si la chequera no existe', () => {
    crear();
    componente.numero.set('1/2');
    componente.buscarPorNumero();
    expect(servicio['seriePorNumero']).not.toHaveBeenCalled();

    servicio['seriePorNumero'].mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 400 })),
    );
    componente.numero.set('1/2/999');
    componente.buscarPorNumero();
    expect(componente.error()).toBe('ERROR: Chequera NO Existe');
    expect(componente.numero()).toBe('');
  });

  it('busca por MercadoPago y limpia sin mensaje si no existe', () => {
    crear();
    componente.idMercadoPago.set('MP-404');
    componente.buscarPorMercadoPago();
    expect(servicio['pagoPorMercadoPago']).toHaveBeenCalledWith('MP-404');
    expect(componente.error()).toBeNull();
    expect(componente.series()).toEqual([]);

    servicio['pagoPorMercadoPago'].mockReturnValue(
      of({ chequeraPagoId: 7, facultadId: 1, tipoChequeraId: 2, chequeraSerieId: 100 }),
    );
    componente.idMercadoPago.set('MP-1');
    componente.buscarPorMercadoPago();
    expect(servicio['seriePorNumero']).toHaveBeenCalledWith(1, 2, 100);
    expect(componente.seleccionada()).toEqual(serie);
  });

  it('delegar valida condición IVA y email, confirma y guarda', () => {
    const confirm = vi.spyOn(globalThis, 'confirm').mockReturnValue(true);
    crear();
    componente.seleccionarChequera(serie);
    componente.condicionIva.set('');
    componente.delegar();
    expect(componente.error()).toBe('ERROR: Falta Condición IVA');
    expect(servicio['guardarDelegacion']).not.toHaveBeenCalled();

    componente.condicionIva.set('Exento');
    componente.email.set('mal');
    servicio['validarEmail'].mockReturnValue(of(false));
    componente.delegar();
    expect(componente.error()).toBe('ERROR: e-mail NO Válido');
    expect(servicio['guardarDelegacion']).not.toHaveBeenCalled();

    servicio['validarEmail'].mockReturnValue(of(true));
    componente.delegar();
    expect(servicio['validarEmail']).toHaveBeenCalledWith('mal');
    expect(servicio['guardarDelegacion']).toHaveBeenCalledWith(serie, {
      cuit: '20123456789',
      razonSocial: 'Razón',
      domicilio: 'Domicilio',
      email: 'mal',
      condicionIva: 'Exento',
    });
    expect(componente.aviso()).toBe('Datos fiscales guardados.');
    confirm.mockRestore();
  });

  it('delegar con email vacío no valida email y pide confirmación', () => {
    const confirm = vi.spyOn(globalThis, 'confirm').mockReturnValue(false);
    crear();
    componente.seleccionarChequera(serie);
    componente.email.set('');

    componente.delegar();

    expect(servicio['validarEmail']).not.toHaveBeenCalled();
    expect(servicio['guardarDelegacion']).not.toHaveBeenCalled();
    confirm.mockRestore();
  });

  it('eliminar sin datos avisa, con datos confirma y limpia todos los campos', () => {
    const confirm = vi.spyOn(globalThis, 'confirm').mockReturnValue(true);
    crear();
    componente.seleccionarChequera(serie);
    componente.delegacion.set(null);
    componente.eliminarDelegacion();
    expect(componente.error()).toBe('ERROR: SIN Datos');
    expect(servicio['eliminarDelegacion']).not.toHaveBeenCalled();

    componente.delegacion.set(delegacion);
    componente.eliminarDelegacion();
    expect(servicio['eliminarDelegacion']).toHaveBeenCalledWith(serie);
    expect(componente.delegacion()).toBeNull();
    expect(componente.cuit()).toBe('');
    expect(componente.condicionIva()).toBe('');
    expect(componente.aviso()).toBe('Eliminado . . .');
    confirm.mockRestore();
  });

  it('envía el recibo seleccionado, muestra mensaje y recarga recibos/pagos', () => {
    crear();
    componente.seleccionarChequera(serie);
    const recibo = componente.recibos()[0];
    componente.seleccionarRecibo(recibo);
    servicio['detalle'].mockClear();

    componente.enviarSeleccionado();

    expect(servicio['enviarRecibo']).toHaveBeenCalledWith(12);
    expect(componente.aviso()).toBe('Reenvío encolado');
    expect(servicio['detalle']).toHaveBeenCalledWith(serie);
    expect(componente.enviando()).toBe(false);
  });

  it('carga el resumen de envíos y muestra el estado detallado del recibo', () => {
    const fixture = crear(true);
    fixture.detectChanges();
    expect(servicio['resumenEnvios']).toHaveBeenCalled();
    expect(componente.resumenEnvio()).toEqual(resumenEnvio);

    componente.seleccionarChequera(serie);
    componente.seleccionarRecibo(componente.recibos()[0]);
    fixture.detectChanges();

    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('Estado de envío de facturas');
    expect(texto).toContain('Enviado el');
    expect(texto).toContain('Detalle del recibo 1000');
    expect(componente.estadoEnvioEtiqueta('ENVIADA')).toBe('Enviada');
    expect(componente.estadoEnvioEtiqueta('ERROR_DEFINITIVO')).toBe('Error definitivo');
    expect(componente.textoEnviar()).toBe('Reenviar');
    expect(componente.puedeEnviarSeleccionado()).toBe(true);
  });

  it('no permite reenviar mientras el recibo está ENVIANDO', () => {
    servicio['detalle'].mockReturnValue(
      of({
        ...detalle,
        recibos: [{ ...detalle.recibos[0], estadoEnvio: 'ENVIANDO' }],
      }),
    );
    crear();
    componente.seleccionarChequera(serie);
    componente.seleccionarRecibo(componente.recibos()[0]);

    expect(componente.puedeEnviarSeleccionado()).toBe(false);
    expect(componente.textoEnviar()).toBe('Enviar');
    componente.enviarSeleccionado();
    expect(servicio['enviarRecibo']).not.toHaveBeenCalled();
  });

  it('descarga el PDF del recibo seleccionado', () => {
    const body = new Blob(['pdf']);
    servicio['pdfRecibo'].mockReturnValue(
      of(
        new HttpResponse({
          body,
          headers: new HttpHeaders({
            'Content-Disposition': 'attachment; filename="recibo.pdf"',
          }),
          status: 200,
        }),
      ),
    );
    crear();
    componente.seleccionarChequera(serie);
    componente.seleccionarRecibo(componente.recibos()[0]);

    componente.verSeleccionado();

    expect(servicio['pdfRecibo']).toHaveBeenCalledWith(12);
    expect(descargarBlob).toHaveBeenCalledWith(
      body,
      'recibo-12.pdf',
      'attachment; filename="recibo.pdf"',
    );
  });

  it('muestra error si falla el PDF', () => {
    servicio['pdfRecibo'].mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 502, error: 'sender caído' })),
    );
    crear();
    componente.seleccionarChequera(serie);
    componente.seleccionarRecibo(componente.recibos()[0]);

    componente.verSeleccionado();

    expect(componente.error()).toBe('sender caído');
    expect(componente.cargandoPdf()).toBe(false);
  });
});
