import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ChequeraSerie } from '../../cobranzas/models/chequera-consulta.models';
import { ChequeraSedeService } from '../data-access/chequera-sede.service';
import { HabilitacionDeudor } from '../models/chequera-sede.models';
import { HabilitacionDeudorComponent } from './habilitacion-deudor';

const serie = {
  chequeraId: 1,
  facultadId: 1,
  tipoChequeraId: 2,
  chequeraSerieId: 100,
  personaId: 1001,
  documentoId: 2,
  lectivoId: 37,
  alternativaId: 1,
  geograficaId: 1,
  facultad: { nombre: 'Ingeniería' },
  tipoChequera: { nombre: 'Cuota' },
  lectivo: { nombre: '2026' },
  geografica: { nombre: 'Centro' },
} as ChequeraSerie;

const persona = {
  uniqueId: 1,
  personaId: '1001',
  documentoId: 2,
  apellido: 'Pérez',
  nombre: 'Ana',
  cuit: '',
};

const sinHabilitacion: HabilitacionDeudor = {
  existe: false,
  tesoreriaEstadoId: null,
  deudaActual: 1500.5,
  manual: false,
  fechaTope: null,
  observaciones: '',
};

describe('HabilitacionDeudorComponent', () => {
  let servicio: {
    lectivos: ReturnType<typeof vi.fn>;
    seriesPorPersona: ReturnType<typeof vi.fn>;
    habilitacionDeudor: ReturnType<typeof vi.fn>;
    guardarHabilitacionDeudor: ReturnType<typeof vi.fn>;
  };
  let componente: HabilitacionDeudorComponent;

  const crear = () => {
    TestBed.configureTestingModule({
      imports: [HabilitacionDeudorComponent],
      providers: [
        provideRouter([]),
        { provide: ChequeraSedeService, useValue: servicio },
      ],
    });
    TestBed.overrideComponent(HabilitacionDeudorComponent, { set: { template: '' } });
    componente = TestBed.createComponent(HabilitacionDeudorComponent).componentInstance;
  };

  beforeEach(() => {
    servicio = {
      lectivos: vi.fn().mockReturnValue(of([{ lectivoId: 37, nombre: '2026' }])),
      seriesPorPersona: vi.fn().mockReturnValue(of([serie])),
      habilitacionDeudor: vi.fn().mockReturnValue(of(sinHabilitacion)),
      guardarHabilitacionDeudor: vi.fn().mockReturnValue(
        of<HabilitacionDeudor>({
          existe: true,
          tesoreriaEstadoId: 10,
          deudaActual: 1500.5,
          manual: true,
          fechaTope: '2026-12-31',
          observaciones: 'autorizado',
        }),
      ),
    };
  });

  it('carga las chequeras de la persona elegida', () => {
    crear();
    componente.elegirPersona(persona);

    expect(servicio.seriesPorPersona).toHaveBeenCalledWith('1001', 2);
    expect(componente.series()).toEqual([serie]);
  });

  it('al seleccionar carga la deuda real y el estado', () => {
    crear();
    componente.seleccionar(serie);

    expect(servicio.habilitacionDeudor).toHaveBeenCalledWith(serie);
    expect(componente.deudaActual()).toBe(1500.5);
    expect(componente.manual()).toBe(false);
    expect(componente.fechaTope()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('arranca marcado cuando la deuda es cero (paridad legacy)', () => {
    servicio.habilitacionDeudor.mockReturnValue(of({ ...sinHabilitacion, deudaActual: 0 }));
    crear();
    componente.seleccionar(serie);

    expect(componente.manual()).toBe(true);
  });

  it('guarda con confirmación y muestra el éxito', () => {
    const confirm = vi.spyOn(globalThis, 'confirm').mockReturnValue(true);
    crear();
    componente.seleccionar(serie);
    componente.manual.set(true);
    componente.fechaTope.set('2026-12-31');
    componente.observaciones.set('autorizado');

    componente.guardar();

    expect(servicio.guardarHabilitacionDeudor).toHaveBeenCalledWith(serie, {
      manual: true,
      fechaTope: '2026-12-31',
      observaciones: 'autorizado',
    });
    expect(componente.mensaje()?.tipo).toBe('ok');
    confirm.mockRestore();
  });

  it('no guarda sin observaciones', () => {
    crear();
    componente.seleccionar(serie);
    componente.observaciones.set('   ');

    componente.guardar();

    expect(servicio.guardarHabilitacionDeudor).not.toHaveBeenCalled();
    expect(componente.mensaje()?.tipo).toBe('error');
  });

  it('no guarda sin fecha tope', () => {
    crear();
    componente.seleccionar(serie);
    componente.observaciones.set('observación');
    componente.fechaTope.set('');

    componente.guardar();

    expect(servicio.guardarHabilitacionDeudor).not.toHaveBeenCalled();
  });

  it('filtra las chequeras por ciclo lectivo', () => {
    crear();
    componente.elegirPersona(persona);

    componente.lectivoId.set(37);
    expect(componente.seriesFiltradas()).toHaveLength(1);

    componente.lectivoId.set(99);
    expect(componente.seriesFiltradas()).toHaveLength(0);
  });

  it('después de guardar una baja no re-marca el checkbox aunque la deuda sea cero', () => {
    const confirm = vi.spyOn(globalThis, 'confirm').mockReturnValue(true);
    servicio.habilitacionDeudor.mockReturnValue(of({ ...sinHabilitacion, deudaActual: 0 }));
    servicio.guardarHabilitacionDeudor.mockReturnValue(
      of<HabilitacionDeudor>({
        existe: true,
        tesoreriaEstadoId: 10,
        deudaActual: 0,
        manual: false,
        fechaTope: '2026-12-31',
        observaciones: 'baja',
      }),
    );
    crear();
    componente.seleccionar(serie);
    expect(componente.manual()).toBe(true);

    componente.manual.set(false);
    componente.observaciones.set('baja');
    componente.guardar();

    expect(componente.manual()).toBe(false);
    confirm.mockRestore();
  });
});
