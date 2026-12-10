import { DecimalPipe } from '@angular/common';
import { NO_ERRORS_SCHEMA, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PermisosService } from '@tesoreria/shared-api';
import { FechaPipe } from '@tesoreria/ui-layout';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EnvioService } from '../envio/data-access/envio.service';
import { AuditoriaEnvioService } from './data-access/auditoria.service';
import { AuditoriaEnvio, AuditoriaEvento } from './models/auditoria.models';
import { AuditoriaEnvioComponent } from './auditoria';

const envioBase: AuditoriaEnvio = {
  chequeraId: 10,
  facultadId: 15,
  facultadNombre: 'Facultad de Ingeniería',
  tipoChequeraId: 400,
  chequeraSerieId: 1567,
  lectivoId: 37,
  lectivoNombre: '2026',
  geograficaId: 1,
  tipoChequera: 'Matrícula',
  personaNombre: 'González, Manuel',
  enviado: true,
  estado: 'ENVIADA',
  solicitudEstado: 'ENVIADO',
  ultimoEnvio: '2026-11-01T10:00:00-03:00',
  destinatarios: ['manuel@example.com'],
  eventos: [],
};

const impresionConBeca: AuditoriaEvento = {
  tipo: 'IMPRESION',
  subtipo: null,
  fecha: '2026-11-01T10:00:00-03:00',
  fechaHasta: null,
  estado: null,
  origen: null,
  jobId: null,
  operador: 'vtorre',
  intentos: null,
  mensaje: null,
  cantidad: null,
  referenciaId: 875396,
  becaPorcentaje: 50,
  becaResolucion: 'RES-2026-123',
  becaFecha: '2026-03-01T00:00:00-03:00',
  cuotas: [
    {
      productoId: 1,
      alternativaId: 1,
      cuotaId: 2,
      titulo: 'Matrícula',
      mes: 3,
      anio: 2026,
      cuotas: 10,
      total: 253000,
      vencimiento1: '2026-03-15T00:00:00-03:00',
      importe1: 253000,
      vencimiento2: null,
      importe2: null,
      vencimiento3: null,
      importe3: null,
    },
  ],
};

describe('AuditoriaEnvioComponent', () => {
  let fixture: ComponentFixture<AuditoriaEnvioComponent>;
  let component: AuditoriaEnvioComponent;
  let auditoria: {
    consultar: ReturnType<typeof vi.fn>;
    reenviar: ReturnType<typeof vi.fn>;
  };

  const crear = async (consultar = vi.fn(() => of([envioBase]))) => {
    auditoria = {
      consultar,
      reenviar: vi.fn(() =>
        of({
          solicitudId: 'a1b2c3d4-0000-0000-0000-000000000000',
          chequeraId: 10,
          estado: 'PENDIENTE',
          intentos: 0,
          enviadoAt: null,
        }),
      ),
    };
    await TestBed.configureTestingModule({
      imports: [AuditoriaEnvioComponent],
      providers: [
        { provide: AuditoriaEnvioService, useValue: auditoria },
        {
          provide: EnvioService,
          useValue: { lectivos: () => of([{ lectivoId: 37, nombre: '2026' }]) },
        },
        { provide: PermisosService, useValue: { hasPermisoSignal: () => signal(true) } },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    })
      .overrideComponent(AuditoriaEnvioComponent, {
        set: { imports: [DecimalPipe, FechaPipe], schemas: [NO_ERRORS_SCHEMA] },
      })
      .compileComponents();

    fixture = TestBed.createComponent(AuditoriaEnvioComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  };

  const prepararBusqueda = () => {
    component.cambiarDocumento('49024730');
    component.buscar();
    fixture.detectChanges();
  };

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('muestra el documento exacto, el buscador de persona y el lectivo del catálogo', async () => {
    await crear();

    expect(fixture.nativeElement.querySelector('ui-persona-exacta')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('ui-buscador-persona')).not.toBeNull();
    const opciones = [...fixture.nativeElement.querySelectorAll('select option')].map((opcion) =>
      opcion.textContent?.trim(),
    );
    expect(opciones).toEqual(['Todos', '2026']);
  });

  it('al elegir una persona por nombre completa el documento y busca con su tipo', async () => {
    await crear();

    component.elegirPersona({
      uniqueId: 1,
      personaId: '49024730',
      documentoId: 2,
      apellido: 'González',
      nombre: 'Manuel',
    });

    expect(component.documento()).toBe('49024730');
    expect(auditoria.consultar).toHaveBeenCalledWith({
      personaId: '49024730',
      documentoId: 2,
      lectivoId: undefined,
    });
    expect(component.resultados()).toEqual([envioBase]);
  });

  it('busca el documento tipeado a mano sin tipo de documento', async () => {
    await crear();

    component.cambiarDocumento('30123456');
    component.buscar();

    expect(auditoria.consultar).toHaveBeenCalledWith({
      personaId: '30123456',
      documentoId: undefined,
      lectivoId: undefined,
    });
  });

  it('muestra facultad, tipo de chequera y nombre del lectivo', async () => {
    await crear();
    prepararBusqueda();

    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('Facultad de Ingeniería');
    expect(texto).toContain('Matrícula');
    expect(texto).toContain('2026');
    expect(texto).not.toContain('lectivo 37');
  });

  it('muestra la beca de la copia impresa en la fila y en el detalle', async () => {
    const conBeca: AuditoriaEnvio = { ...envioBase, eventos: [impresionConBeca] };
    await crear(vi.fn(() => of([conBeca])));
    prepararBusqueda();

    const textoFila = fixture.nativeElement.textContent as string;
    expect(textoFila).toContain('Beca 50 %');

    const boton = [...fixture.nativeElement.querySelectorAll('button')].find((elemento) =>
      (elemento.textContent ?? '').includes('Ver copia'),
    ) as HTMLButtonElement | undefined;
    expect(boton).toBeTruthy();
    boton?.click();
    fixture.detectChanges();

    const textoDetalle = fixture.nativeElement.textContent as string;
    expect(textoDetalle).toContain('Resolución RES-2026-123');
    expect(textoDetalle).toContain('Matrícula');
  });

  it('sigue el reenvío por polling y muestra el resultado final', async () => {
    const consultar = vi
      .fn()
      .mockReturnValueOnce(of([envioBase]))
      .mockReturnValue(of([{ ...envioBase, solicitudEstado: 'ENVIADO' }]));
    await crear(consultar);
    prepararBusqueda();
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    vi.useFakeTimers();
    component.reenviar(envioBase);

    expect(component.reenviando().has(10)).toBe(true);
    expect(component.mensajes()[10]?.texto).toBe('Reenvío en proceso…');

    vi.advanceTimersByTime(0);
    fixture.detectChanges();

    expect(component.reenviando().has(10)).toBe(false);
    expect(component.mensajes()[10]?.texto).toBe('Reenvío completado.');
    expect(component.mensajes()[10]?.tipo).toBe('ok');

    vi.advanceTimersByTime(6000);
    fixture.detectChanges();
    expect(component.mensajes()[10]).toBeUndefined();
  });

  it('deja visible el error cuando el reenvío falla', async () => {
    const consultar = vi
      .fn()
      .mockReturnValueOnce(of([envioBase]))
      .mockReturnValue(of([{ ...envioBase, solicitudEstado: 'FALLIDO' }]));
    await crear(consultar);
    prepararBusqueda();
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    vi.useFakeTimers();
    component.reenviar(envioBase);
    vi.advanceTimersByTime(0);
    fixture.detectChanges();

    expect(component.mensajes()[10]?.tipo).toBe('error');
    expect(component.mensajes()[10]?.texto).toContain('Reenvío fallido');

    vi.advanceTimersByTime(6000);
    expect(component.mensajes()[10]).toBeDefined();
  });

  it('corta el polling a los dos minutos y avisa que sigue en proceso', async () => {
    const consultar = vi.fn(() => of([{ ...envioBase, solicitudEstado: 'PENDIENTE' }]));
    await crear(consultar);
    prepararBusqueda();
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    vi.useFakeTimers();
    component.reenviar(envioBase);
    vi.advanceTimersByTime(120_000);
    fixture.detectChanges();

    expect(component.reenviando().has(10)).toBe(false);
    expect(component.mensajes()[10]?.texto).toContain('sigue en proceso');
  });

  it('cancela el polling y limpia los avisos al iniciar otra búsqueda', async () => {
    const consultar = vi.fn(() => of([{ ...envioBase, solicitudEstado: 'PENDIENTE' }]));
    await crear(consultar);
    prepararBusqueda();
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    vi.useFakeTimers();
    component.reenviar(envioBase);
    component.buscar();

    expect(component.reenviando().has(10)).toBe(false);
    expect(component.mensajes()[10]).toBeUndefined();
  });
});
