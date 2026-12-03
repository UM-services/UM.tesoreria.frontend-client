import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { API_URL } from '@tesoreria/shared-api';
import { of } from 'rxjs';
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
  let servicio: { preview: ReturnType<typeof vi.fn>; generar: ReturnType<typeof vi.fn> };

  function crear(canal: string): ComponentFixture<GenerarProcesoComponent> {
    servicio = { preview: vi.fn(() => of(PREVIEW)), generar: vi.fn() };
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

  it('no manda el filtro de persona en otros canales aunque haya una persona cargada', () => {
    const fixture = crear('pmc');
    fixture.componentInstance.persona.set({
      uniqueId: 1,
      personaId: '45719365',
      documentoId: 1,
      apellido: 'Pérez',
      nombre: 'Juan',
    });

    fixture.componentInstance.previsualizar();

    expect(servicio.preview).toHaveBeenCalledWith(
      'pmc',
      expect.objectContaining({ personaId: null, documentoId: null }),
    );
  });
});