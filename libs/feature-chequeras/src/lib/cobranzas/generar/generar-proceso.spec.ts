import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { API_URL } from '@tesoreria/shared-api';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GeneracionService } from '../data-access/generacion.service';
import { PreviewGeneracion } from '../models/generacion.models';
import { GenerarProcesoComponent } from './generar-proceso';

const PREVIEW: PreviewGeneracion = {
  canal: 'SANTANDER_EFECTIVO',
  registros: 1,
  total: 100,
  excluidos: 0,
  inconsistencias: [],
  lineas: [],
};

describe('GenerarProcesoComponent', () => {
  let servicio: {
    preview: ReturnType<typeof vi.fn>;
    generar: ReturnType<typeof vi.fn>;
    obtenerCuota: ReturnType<typeof vi.fn>;
    actualizarCuota: ReturnType<typeof vi.fn>;
    recalcularBarras: ReturnType<typeof vi.fn>;
    recalcularBarrasLote: ReturnType<typeof vi.fn>;
  };

  function crear(canal: string): ComponentFixture<GenerarProcesoComponent> {
    servicio = {
      preview: vi.fn(() => of(PREVIEW)),
      generar: vi.fn(),
      obtenerCuota: vi.fn(),
      actualizarCuota: vi.fn(),
      recalcularBarras: vi.fn(),
      recalcularBarrasLote: vi.fn(),
    };
    TestBed.configureTestingModule({
      imports: [GenerarProcesoComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: '/api/tesoreria/core/auth' },
        { provide: GeneracionService, useValue: servicio },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ canal }) } },
        },
      ],
    });
    const fixture = TestBed.createComponent(GenerarProcesoComponent);
    fixture.detectChanges();
    return fixture;
  }

  beforeEach(() => TestBed.resetTestingModule());

  it('muestra el buscador de persona sólo en Santander Efectivo', () => {
    const santander = crear('santander-efectivo');
    expect(santander.nativeElement.querySelector('ui-buscador-persona')).not.toBeNull();

    TestBed.resetTestingModule();
    const pmc = crear('pmc');
    expect(pmc.nativeElement.querySelector('ui-buscador-persona')).toBeNull();
  });

  it('sin persona elegida pide todas las cuotas del período', () => {
    const fixture = crear('santander-efectivo');

    fixture.componentInstance.previsualizar();

    expect(servicio.preview).toHaveBeenCalledWith(
      'santander-efectivo',
      expect.objectContaining({ personaId: null, documentoId: null }),
    );
  });

  it('con persona elegida envía su número y tipo de documento, y al quitarla vuelve a todos', () => {
    const fixture = crear('santander-efectivo');
    const componente = fixture.componentInstance;

    componente.elegirPersona({
      uniqueId: 1,
      personaId: '45719365',
      documentoId: 1,
      apellido: 'Pérez',
      nombre: 'Juan',
    });
    componente.previsualizar();
    expect(servicio.preview).toHaveBeenLastCalledWith(
      'santander-efectivo',
      expect.objectContaining({ personaId: 45719365, documentoId: 1 }),
    );

    componente.quitarPersona();
    componente.previsualizar();
    expect(servicio.preview).toHaveBeenLastCalledWith(
      'santander-efectivo',
      expect.objectContaining({ personaId: null, documentoId: null }),
    );
  });

  it('Santander Efectivo pide ONLINE por defecto y manda el tipo de publicación elegido', () => {
    const fixture = crear('santander-efectivo');
    const componente = fixture.componentInstance;

    componente.previsualizar();
    expect(servicio.preview).toHaveBeenLastCalledWith(
      'santander-efectivo',
      expect.objectContaining({ tipoPublicacion: 'ONLINE' }),
    );

    componente.tipoPublicacion.set('BATCH');
    componente.previsualizar();
    expect(servicio.preview).toHaveBeenLastCalledWith(
      'santander-efectivo',
      expect.objectContaining({ tipoPublicacion: 'BATCH' }),
    );
  });

  it('muestra el selector de tipo de publicación sólo en Santander Efectivo', () => {
    const santander = crear('santander-efectivo');
    const opciones = Array.from(
      santander.nativeElement.querySelectorAll('select option'),
    ).map(opcion => (opcion as HTMLOptionElement).value);
    expect(opciones).toEqual(['ONLINE', 'BATCH']);

    TestBed.resetTestingModule();
    const pmc = crear('pmc');
    expect(pmc.nativeElement.querySelector('select')).toBeNull();
  });

  it('no manda el tipo de publicación en otros canales', () => {
    const fixture = crear('pmc');
    fixture.componentInstance.tipoPublicacion.set('BATCH');

    fixture.componentInstance.previsualizar();

    expect(servicio.preview).toHaveBeenCalledWith(
      'pmc',
      expect.objectContaining({ tipoPublicacion: null }),
    );
  });

  it('muestra el dueño y la cuota cuando el 422 trae inconsistencias estructuradas', () => {
    const fixture = crear('pmc');
    const componente = fixture.componentInstance;
    servicio.preview.mockReturnValue(of({ ...PREVIEW, canal: 'PMC' }));
    servicio.generar.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 422,
            error: {
              status: 422,
              message: 'No se puede generar el archivo: 1 boleta(s) con código de barras inconsistente.',
              total: 1,
              truncado: false,
              inconsistencias: [
                {
                  chequeraCuotaId: 555,
                  debitoId: null,
                  descripcion: 'código de barras inconsistente: fecha del 1er vencimiento',
                  severidad: 'BLOQUEANTE',
                  causa: 'CODIGO_BARRAS',
                  referencia: {
                    chequeraId: 1,
                    facultadId: 1,
                    facultadNombre: 'Ingeniería',
                    tipoChequeraId: 2,
                    tipoChequeraNombre: 'Pregrado',
                    chequeraSerieId: 14160,
                    geograficaNombre: 'Centro',
                    lectivoNombre: '2026',
                    personaId: 45719365,
                    documentoId: 1,
                    personaNombre: 'Pérez, Juan',
                    productoId: 1,
                    productoNombre: 'Matrícula',
                    alternativaId: 1,
                    cuotaId: 2,
                    mes: 11,
                    anho: 2026,
                    vencimiento1: '2026-12-26T00:00:00Z',
                    importe1: 193000,
                    codigoBarras: null,
                  },
                },
              ],
            },
          }),
      ),
    );

    componente.previsualizar();
    componente.generar();
    fixture.detectChanges();

    expect(componente.inconsistencias()).toHaveLength(1);
    expect(componente.bloqueantes()).toBe(1);
    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('Pérez, Juan');
    expect(texto).toContain('14160');
    expect(texto).toContain('Código de barras');
    expect(texto).toContain('Recalcular código');
    expect(texto).toContain('Editar cuota');
    expect(texto).toContain('Ver chequera');
  });

  it('filtra las inconsistencias por persona o documento', () => {
    const fixture = crear('pmc');
    const componente = fixture.componentInstance;
    componente.inconsistencias.set([
      {
        chequeraCuotaId: 1,
        debitoId: null,
        descripcion: 'código de barras vacío',
        severidad: 'BLOQUEANTE',
        causa: 'CODIGO_BARRAS',
        referencia: {
          chequeraId: 1, facultadId: 1, facultadNombre: 'Ingeniería', tipoChequeraId: 2,
          tipoChequeraNombre: 'Pregrado', chequeraSerieId: 14160, geograficaNombre: 'Centro',
          lectivoNombre: '2026', personaId: 45719365, documentoId: 1, personaNombre: 'Pérez, Juan',
          productoId: 1, productoNombre: 'Matrícula', alternativaId: 1, cuotaId: 2, mes: 11,
          anho: 2026, vencimiento1: null, importe1: 1, codigoBarras: null,
        },
      },
      {
        chequeraCuotaId: 2,
        debitoId: null,
        descripcion: 'código de barras vacío',
        severidad: 'ADVERTENCIA',
        causa: 'DATOS_CUOTA',
        referencia: {
          chequeraId: 1, facultadId: 1, facultadNombre: 'Ingeniería', tipoChequeraId: 2,
          tipoChequeraNombre: 'Pregrado', chequeraSerieId: 999, geograficaNombre: 'Centro',
          lectivoNombre: '2026', personaId: 11111111, documentoId: 1, personaNombre: 'Gómez, Ana',
          productoId: 1, productoNombre: 'Matrícula', alternativaId: 1, cuotaId: 2, mes: 11,
          anho: 2026, vencimiento1: null, importe1: 1, codigoBarras: null,
        },
      },
    ]);
    fixture.detectChanges();

    componente.filtroInconsistencias.set('gómez');
    fixture.detectChanges();

    expect(componente.inconsistenciasVisibles()).toHaveLength(1);
    expect(componente.inconsistenciasVisibles()[0].referencia?.personaNombre).toBe('Gómez, Ana');
  });

  it('informa la causa y sólo ofrece recalcular cuando el problema es el código de barras', () => {
    const fixture = crear('pmc');
    const componente = fixture.componentInstance;
    const barcode = {
      chequeraCuotaId: 1,
      debitoId: null,
      descripcion: 'código de barras inconsistente',
      severidad: 'BLOQUEANTE' as const,
      causa: 'CODIGO_BARRAS' as const,
      referencia: null,
    };

    expect(componente.causaEtiqueta('CODIGO_BARRAS')).toBe('Código de barras');
    expect(componente.causaEtiqueta('DATOS_CUOTA')).toBe('Datos de la cuota');
    expect(componente.puedeRecalcular(barcode)).toBe(true);
    expect(componente.puedeRecalcular({ ...barcode, causa: 'DATOS_CUOTA' })).toBe(false);
  });

  it('recalcular el código llama al servicio y refresca la previsualización', () => {
    const fixture = crear('pmc');
    const componente = fixture.componentInstance;
    servicio.recalcularBarras.mockReturnValue(of({}));

    componente.recalcularBarras({
      chequeraCuotaId: 5,
      debitoId: null,
      descripcion: 'código de barras inconsistente',
      severidad: 'BLOQUEANTE',
      causa: 'CODIGO_BARRAS',
      referencia: null,
    });

    expect(servicio.recalcularBarras).toHaveBeenCalledWith(5);
    expect(servicio.preview).toHaveBeenCalled();
  });

  it('recalcula en lote sólo las cuotas distintas con problema de código de barras', () => {
    const fixture = crear('pmc');
    const componente = fixture.componentInstance;
    componente.inconsistencias.set([
      {
        chequeraCuotaId: 1,
        debitoId: null,
        descripcion: 'x',
        severidad: 'BLOQUEANTE',
        causa: 'CODIGO_BARRAS',
        referencia: null,
      },
      {
        chequeraCuotaId: 1,
        debitoId: null,
        descripcion: 'y',
        severidad: 'BLOQUEANTE',
        causa: 'CODIGO_BARRAS',
        referencia: null,
      },
      {
        chequeraCuotaId: 2,
        debitoId: null,
        descripcion: 'z',
        severidad: 'ADVERTENCIA',
        causa: 'DATOS_CUOTA',
        referencia: null,
      },
    ]);
    servicio.recalcularBarrasLote.mockReturnValue(
      of({ procesadas: 1, recalculadas: 1, omitidas: [] }),
    );
    const confirm = vi.spyOn(globalThis, 'confirm').mockReturnValue(true);

    componente.recalcularLote();

    expect(confirm).toHaveBeenCalled();
    expect(servicio.recalcularBarrasLote).toHaveBeenCalledWith([1]);
    expect(servicio.preview).toHaveBeenCalled();
    confirm.mockRestore();
  });

  it('no manda el filtro de persona en otros canales aunque haya una persona cargada', () => {
    const fixture = crear('pmc');
    fixture.componentInstance.persona.set({
      uniqueId: 1,
      personaId: '45719365',
      documentoId: 1,
      apellido: 'Pérez',
      nombre: 'Juan',
      cuit: '20457193651',
    });

    fixture.componentInstance.previsualizar();

    expect(servicio.preview).toHaveBeenCalledWith(
      'pmc',
      expect.objectContaining({ personaId: null, documentoId: null }),
    );
  });
});