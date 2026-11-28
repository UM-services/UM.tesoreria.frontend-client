import { HttpResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EntregaService } from '../data-access/entrega.service';
import { EmisionService } from '../data-access/emision.service';
import { BorradorListadoItem, FacultadSedeBorradorResumen } from '../models/emision.models';
import { BorradoresPendientesComponent } from './borradores-pendientes';

const resumen = (overrides: Partial<FacultadSedeBorradorResumen> = {}): FacultadSedeBorradorResumen => ({
  facultadId: 14,
  facultad: 'Facultad de Ciencias Médicas',
  geograficaId: 1,
  geografica: 'Mendoza',
  cantidad: 2,
  ...overrides,
});

const item = (overrides: Partial<BorradorListadoItem> = {}): BorradorListadoItem => ({
  borradorId: 1,
  estado: 'ABIERTO',
  personaId: 49024730,
  documentoId: 1,
  personaApellido: 'Pérez',
  personaNombre: 'Ana',
  facultadId: 14,
  facultadNombre: 'Facultad de Ciencias Médicas',
  geograficaId: 1,
  geograficaNombre: 'Mendoza',
  tipoChequeraId: 2,
  tipoChequeraNombre: 'Grado',
  lectivoId: 38,
  lectivoNombre: 'Lectivo 2026 - 2027',
  alternativaId: 1,
  arancelTipoId: 3,
  chequeraSerieId: 10,
  totalBorrador: 2100,
  usuarioId: '42',
  usuarioNombre: 'Pérez, Ana',
  createdAt: '2026-11-18T10:00:00Z',
  updatedAt: '2026-11-18T10:00:00Z',
  ...overrides,
});

describe('BorradoresPendientesComponent', () => {
  let fixture: ComponentFixture<BorradoresPendientesComponent>;
  let emision: {
    lectivos: ReturnType<typeof vi.fn>;
    resumenBorradores: ReturnType<typeof vi.fn>;
    listarBorradores: ReturnType<typeof vi.fn>;
    descartar: ReturnType<typeof vi.fn>;
  };
  let entrega: { descargarBorrador: ReturnType<typeof vi.fn> };

  const crear = async () => {
    TestBed.configureTestingModule({
      imports: [BorradoresPendientesComponent],
      providers: [
        provideRouter([]),
        { provide: EmisionService, useValue: emision },
        { provide: EntregaService, useValue: entrega },
      ],
    });
    fixture = TestBed.createComponent(BorradoresPendientesComponent);
    fixture.detectChanges();
    await fixture.whenStable();
  };

  beforeEach(() => {
    emision = {
      lectivos: vi.fn().mockReturnValue(of([{ lectivoId: 38, nombre: 'Lectivo 2026 - 2027' }])),
      resumenBorradores: vi.fn().mockReturnValue(of([resumen()])),
      listarBorradores: vi.fn().mockReturnValue(
        of({
          items: [item()],
          total: 1,
          page: 0,
          size: 20,
        }),
      ),
      descartar: vi.fn().mockReturnValue(of(undefined)),
    };
    entrega = {
      descargarBorrador: vi
        .fn()
        .mockReturnValue(of(new HttpResponse({ body: new Blob(['x']), status: 200 }))),
    };
  });

  it('muestra los borradores abiertos de la unidad y sede con el creador', async () => {
    emision.resumenBorradores.mockReturnValue(
      of([
        resumen(),
        resumen({ facultadId: 15, facultad: 'Escuela Técnica', geograficaId: 2, geografica: 'San Rafael' }),
      ]),
    );
    emision.listarBorradores.mockReturnValue(
      of({
        items: [
          item(),
          item({
            borradorId: 2,
            personaApellido: 'Gómez',
            personaNombre: 'Luis',
            tipoChequeraNombre: 'Arancel Gimnasio',
          }),
        ],
        total: 2,
        page: 0,
        size: 20,
      }),
    );

    await crear();

    const texto = (fixture.nativeElement as HTMLElement).textContent?.replace(/\s+/g, ' ') ?? '';
    expect(texto).toContain('Borradores abiertos');
    expect(texto).toContain('Facultad de Ciencias Médicas');
    expect(texto).toContain('Mendoza');
    expect(texto).toContain('Pérez, Ana');
    expect(texto).toContain('Gómez, Luis');
    expect(texto).toContain('Grado');
    expect(texto).toContain('Arancel Gimnasio');
    expect(texto).toContain('Lectivo 2026 - 2027');
    expect(texto).toContain('Pérez, Ana');
    expect(emision.listarBorradores).toHaveBeenCalledWith({
      lectivoId: 38,
      // El primer destino se elige por orden alfabético de facultad.
      facultadId: 15,
      geograficaId: 2,
      page: 0,
      size: 20,
    });
  });

  it('vuelve a pedir el listado al cambiar de unidad y sede', async () => {
    emision.resumenBorradores.mockReturnValue(
      of([
        resumen(),
        resumen({ facultadId: 15, facultad: 'Escuela Técnica', geograficaId: 2, geografica: 'San Rafael' }),
      ]),
    );
    await crear();

    fixture.componentInstance.cambiarDestino('15-2');
    fixture.detectChanges();
    await fixture.whenStable();

    expect(emision.listarBorradores).toHaveBeenLastCalledWith({
      lectivoId: 38,
      facultadId: 15,
      geograficaId: 2,
      page: 0,
      size: 20,
    });
  });

  it('imprime el borrador a través del servicio de entrega', async () => {
    await crear();

    const boton = [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')].find(b =>
      b.textContent?.includes('Imprimir borrador'),
    ) as HTMLButtonElement;
    boton.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(entrega.descargarBorrador).toHaveBeenCalledWith(1);
  });

  it('descarta el borrador y recarga el listado y el resumen', async () => {
    vi.spyOn(globalThis, 'confirm').mockReturnValue(true);
    await crear();
    const listados = emision.listarBorradores.mock.calls.length;
    const resumenes = emision.resumenBorradores.mock.calls.length;

    fixture.componentInstance.descartar(item());
    fixture.detectChanges();
    await fixture.whenStable();

    expect(emision.descartar).toHaveBeenCalledWith(1);
    expect(emision.listarBorradores.mock.calls.length).toBeGreaterThan(listados);
    expect(emision.resumenBorradores.mock.calls.length).toBeGreaterThan(resumenes);
  });
});
