import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_URL, PermisosService } from '@tesoreria/shared-api';
import { beforeEach, describe, expect, it } from 'vitest';
import { Contrato } from '../models/contratados.models';
import { ContratosComponent, mesesInclusivos } from './contratos';

describe('mesesInclusivos', () => {
  it('cuenta los meses inclusivos del contrato', () => {
    expect(mesesInclusivos('2026-12-01', '2026-12-01')).toBe(1);
    expect(mesesInclusivos('2026-12-01', '2027-02-01')).toBe(3);
    expect(mesesInclusivos('2026-12-01', '2027-12-01')).toBe(13);
  });

  it('devuelve 0 con fechas incoherentes o incompletas', () => {
    expect(mesesInclusivos('2027-01-01', '2026-12-01')).toBe(0);
    expect(mesesInclusivos('', '2026-12-01')).toBe(0);
  });
});

/**
 * Contrato de la pantalla de contratos: facultad, sede y cargo salen de sus catálogos
 * (facultades/sedes del core; cursos y cargos de haberes-core), nunca de valores a mano.
 */
describe('ContratosComponent', () => {
  let http: HttpTestingController;

  function contrato(): Contrato {
    return {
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
    };
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ContratosComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: '/api/tesoreria/core/auth' },
        {
          provide: PermisosService,
          useValue: { hasPermiso: () => true, hasPermisoSignal: () => () => true },
        },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  it('carga facultades, sedes y cargos desde los catálogos', () => {
    const fixture = TestBed.createComponent(ContratosComponent);
    fixture.componentInstance.persona.set({
      uniqueId: 1,
      personaId: '100',
      documentoId: 1,
      apellido: 'Pérez',
      nombre: 'Ana',
      cuit: '27100123453',
    });
    fixture.componentInstance.seleccionado.set(contrato());
    fixture.detectChanges();

    http
      .expectOne('/api/tesoreria/core/facultad/')
      .flush([{ facultadId: 1, nombre: 'Ingeniería' }]);
    http
      .expectOne('/api/tesoreria/core/geografica/')
      .flush([{ geograficaId: 2, nombre: 'Campus' }]);
    http
      .expectOne('/api/tesoreria/core/contratado/catalogo/cargotipo')
      .flush([{ cargoTipoId: 3, nombre: 'Titular', aCargo: 0 }]);
    fixture.detectChanges();

    const facultad = fixture.nativeElement.querySelector('#contratoFacultad') as HTMLSelectElement;
    const sede = fixture.nativeElement.querySelector('#contratoSede') as HTMLSelectElement;
    const cargo = fixture.nativeElement.querySelector('#cursoCargo') as HTMLSelectElement;

    expect(facultad.tagName).toBe('SELECT');
    expect(facultad.options[0].textContent).toContain('Ingeniería');
    expect(sede.tagName).toBe('SELECT');
    expect(sede.options[0].textContent).toContain('Campus');
    expect(cargo.options[0].textContent).toContain('Titular');
  });

  it('si el catálogo no está disponible avisa y deshabilita agregar curso sin bloquear la pantalla', () => {
    const fixture = TestBed.createComponent(ContratosComponent);
    fixture.componentInstance.persona.set({
      uniqueId: 1,
      personaId: '100',
      documentoId: 1,
      apellido: 'Pérez',
      nombre: 'Ana',
      cuit: '27100123453',
    });
    fixture.componentInstance.seleccionado.set(contrato());
    fixture.detectChanges();

    http
      .expectOne('/api/tesoreria/core/facultad/')
      .flush([{ facultadId: 1, nombre: 'Ingeniería' }]);
    http
      .expectOne('/api/tesoreria/core/geografica/')
      .flush([{ geograficaId: 2, nombre: 'Campus' }]);
    http
      .expectOne('/api/tesoreria/core/contratado/catalogo/cargotipo')
      .flush(
        { detail: 'No se pudieron cargar los catálogos de cursos. Reintentá en unos minutos.' },
        { status: 503, statusText: 'Service Unavailable' },
      );
    fixture.detectChanges();

    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('No se pudieron cargar los catálogos de cursos');
    const boton = [...fixture.nativeElement.querySelectorAll('button')].find((elemento) =>
      elemento.textContent?.includes('Agregar curso'),
    ) as HTMLButtonElement | undefined;
    expect(boton?.disabled).toBe(true);
  });
});
