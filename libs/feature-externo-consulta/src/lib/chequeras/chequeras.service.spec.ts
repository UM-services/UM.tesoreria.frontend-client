import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ChequeraEstado } from './chequeras.models';
import { ChequerasService, TAMANIO_PAGINA } from './chequeras.service';

const chequera = {
  facultadId: 1,
  tipoChequeraId: 2,
  chequeraSerieId: 300,
  alternativaId: 4,
} as ChequeraEstado;

describe('ChequerasService', () => {
  let service: ChequerasService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ChequerasService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('pide las facultades del usuario sobre la base del core', () => {
    let resultado: unknown;
    service.facultadesUsuario(7).subscribe((valor) => (resultado = valor));

    const req = http.expectOne((r) => r.url.endsWith('/core/usuarioChequeraFacultad/user/7'));
    expect(req.request.url).not.toContain('/auth/');
    req.flush([{ userId: 7, facultadId: 1 }]);

    expect(resultado).toEqual([{ userId: 7, facultadId: 1 }]);
  });

  it('pide las sedes y clases de chequera asignadas al usuario', () => {
    let sedes: unknown;
    let clases: unknown;
    service.sedesUsuario(7).subscribe((valor) => (sedes = valor));
    service.clasesUsuario(7).subscribe((valor) => (clases = valor));

    const reqSede = http.expectOne((r) => r.url.endsWith('/core/usuarioChequeraGeografica/user/7'));
    expect(reqSede.request.url).not.toContain('/auth/');
    reqSede.flush([{ userId: 7, geograficaId: 1 }]);
    const reqClase = http.expectOne((r) =>
      r.url.endsWith('/core/usuarioChequeraClaseChequera/user/7'),
    );
    reqClase.flush([{ userId: 7, claseChequeraId: 2 }]);

    expect(sedes).toEqual([{ userId: 7, geograficaId: 1 }]);
    expect(clases).toEqual([{ userId: 7, claseChequeraId: 2 }]);
  });

  it('pide los catálogos de documentos y lectivos', () => {
    service.documentos().subscribe();
    service.lectivos().subscribe();

    http.expectOne((r) => r.url.endsWith('/core/documento/')).flush([]);
    http.expectOne((r) => r.url.endsWith('/core/lectivo/reverse')).flush([]);
  });

  it('consulta las chequeras de las asignaciones del usuario con persona, documento y página', () => {
    service.chequerasPorUsuario(7, 30, '30123456', 1, 2).subscribe();

    const req = http.expectOne((r) =>
      r.url.endsWith('/core/chequeraSerie/usuario/7/lectivo/30/asignaciones'),
    );
    expect(req.request.params.get('personaId')).toBe('30123456');
    expect(req.request.params.get('documentoId')).toBe('1');
    expect(req.request.params.get('page')).toBe('2');
    expect(req.request.params.get('size')).toBe(String(TAMANIO_PAGINA));
    req.flush({ content: [] });
  });

  it('pide el estado y la deuda de la chequera al core', () => {
    service.estado(chequera).subscribe();
    service.deuda(chequera).subscribe();

    http.expectOne((r) => r.url.endsWith('/core/chequera/estado/1/2/300/4')).flush({});
    http.expectOne((r) => r.url.endsWith('/core/chequeraCuota/deuda/1/2/300')).flush({});
  });

  it('busca chequeras por número completo o por facultad y serie', () => {
    service.chequeraPorNumero(1, 2, 14160).subscribe();
    service.chequerasPorSerie(1, 14160).subscribe();

    http.expectOne((r) => r.url.endsWith('/core/chequeraSerie/unique/1/2/14160')).flush({});
    http.expectOne((r) => r.url.endsWith('/core/chequeraSerie/bynumber/1/14160')).flush([]);
  });

  it('pide las materias inscriptas al core, sin el número de alternativa', () => {
    // protects=la ruta exacta del endpoint aparte de materias (facultad/tipo/serie) sobre el core;
    // fails_when=se agrega la alternativa, se usa otra base o se vuelve a pedir dentro del estado;
    // no_claim=no prueba la respuesta real del core ni que la ruta exista en el gateway.
    let resultado: unknown;
    service.materiasInscriptas(chequera).subscribe((valor) => (resultado = valor));

    const req = http.expectOne((r) => r.url.endsWith('/core/materiasInscriptas/1/2/300'));
    expect(req.request.method).toBe('GET');
    req.flush([{ fuente: 'SIUM', estado: 'OK', cursos: [] }]);

    expect(resultado).toEqual([{ fuente: 'SIUM', estado: 'OK', cursos: [] }]);
  });

  it('materiasInscriptas devuelve una lista vacía si el core responde sin cuerpo', () => {
    // protects=una respuesta nula no rompe el modal; fails_when=devuelve null o lanza;
    // no_claim=no prueba qué manda el core para una chequera que no es de grado.
    let resultado: unknown;
    service.materiasInscriptas(chequera).subscribe((valor) => (resultado = valor));
    http.expectOne((r) => r.url.endsWith('/core/materiasInscriptas/1/2/300')).flush(null);
    expect(resultado).toEqual([]);
  });

  it('pide el PDF de estado al servicio report sin filtrar por tipo de débito', () => {
    service.descargarPdfEstado(chequera).subscribe();
    const req = http.expectOne((r) =>
      r.url.endsWith(
        '/report/chequeras/estado/facultad/1/tipoChequera/2/chequeraSerie/300/alternativa/4',
      ),
    );
    expect(req.request.method).toBe('GET');
    expect(req.request.body).toBeNull();
    expect(req.request.responseType).toBe('blob');
    req.flush(new Blob(['%PDF']));
  });

  it('serie pide la chequera completa por unique', () => {
    // protects=la serie con chequeraId/observaciones sale del endpoint unique;
    // fails_when=usa bynumber o no codifica facultad/tipo/serie.
    let resultado: unknown;
    service.serie(chequera).subscribe((valor) => (resultado = valor));
    const req = http.expectOne((r) => r.url.endsWith('/core/chequeraSerie/unique/1/2/300'));
    expect(req.request.method).toBe('GET');
    req.flush({ chequeraId: 55, observaciones: 'nota' });
    expect(resultado).toEqual({ chequeraId: 55, observaciones: 'nota' });
  });

  it('guardarObservaciones hace PUT de la serie completa con la observación nueva', () => {
    // protects=el core reemplaza todos los campos, así que se reenvía el objeto original;
    // fails_when=manda sólo las observaciones (perdería el resto) o usa otra ruta.
    const serie = {
      chequeraId: 55,
      facultadId: 1,
      tipoChequeraId: 2,
      chequeraSerieId: 300,
      observaciones: 'vieja',
    };
    service.guardarObservaciones(serie, 'nueva').subscribe();
    const req = http.expectOne((r) => r.url.endsWith('/core/chequeraSerie/55'));
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ ...serie, observaciones: 'nueva' });
    req.flush({ ...serie, observaciones: 'nueva' });
  });

  it('suspension devuelve null cuando el core responde 400 (persona no suspendida)', () => {
    // protects=la ausencia de suspensión es un estado normal, no un error;
    // fails_when=propaga el 400 y rompe el panel de acciones.
    let resultado: unknown = 'sin respuesta';
    service.suspension(30123456, 1).subscribe((valor) => (resultado = valor));
    const req = http.expectOne((r) => r.url.endsWith('/core/personaSuspendido/unique/30123456/1'));
    req.flush({ message: 'No existe' }, { status: 400, statusText: 'Bad Request' });
    expect(resultado).toBeNull();
  });

  it('suspender y desuspender usan POST y DELETE del core', () => {
    // protects=la suspensión se crea con la sede de la chequera y se borra por id;
    // fails_when=usa otra ruta o no envía la facultad/sede.
    const solicitud = {
      personaId: 30123456,
      documentoId: 1,
      facultadId: 1,
      geograficaId: 2,
      notificado: 0,
    };
    service.suspender(solicitud).subscribe();
    const alta = http.expectOne((r) => r.url.endsWith('/core/personaSuspendido/'));
    expect(alta.request.method).toBe('POST');
    expect(alta.request.body).toEqual(solicitud);
    alta.flush({ personaSuspendidoId: 9 });

    service.desuspender(9).subscribe();
    const baja = http.expectOne((r) => r.url.endsWith('/core/personaSuspendido/9'));
    expect(baja.request.method).toBe('DELETE');
    baja.flush(null);
  });

  it('recalcularPagado hace POST al endpoint de estado', () => {
    // protects=usa el endpoint nuevo de recalcular y no el legacy de pagos;
    // fails_when=no incluye facultad/tipo/serie en la ruta.
    let resultado: unknown;
    service.recalcularPagado(chequera).subscribe((valor) => (resultado = valor));
    const req = http.expectOne((r) =>
      r.url.endsWith('/core/chequera/estado/1/2/300/recalcularPagado'),
    );
    expect(req.request.method).toBe('POST');
    req.flush({ cuotas: 3 });
    expect(resultado).toEqual({ cuotas: 3 });
  });
});