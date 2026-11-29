import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PermisosService } from '@tesoreria/shared-api';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EmisionService } from '../data-access/emision.service';
import { EnvioService } from '../envio/data-access/envio.service';
import { ProcesosService } from './data-access/procesos.service';
import { ProcesosComponent } from './procesos';

const resumen = [
  { facultadId: 5, facultad: 'Ingeniería', geograficaId: 1, geografica: 'Central', cantidad: 3 },
  { facultadId: 2, facultad: 'Económicas', geograficaId: 5, geografica: 'Norte', cantidad: 2 },
];

const proceso = {
  procesoId: 7,
  lectivoId: 37,
  facultadId: 5,
  geograficaId: 1,
  claseChequeraId: null,
  origen: 'ENVIO',
  soloNoEnviadas: true,
  codigoBarras: false,
  estado: 'PENDIENTE',
  jobEmisionId: null,
  jobDebitosId: null,
  jobMailingId: null,
  totalBorradores: 0,
  emitidasOk: 0,
  emitidasOmitidas: 0,
  emitidasError: 0,
  debitosOk: 0,
  debitosError: 0,
  enviadasOk: 0,
  enviadasOmitidas: 0,
  enviadasError: 0,
  usuarioId: 1,
  usuarioLogin: 'operador',
  iniciado: null,
  finalizado: null,
  mensaje: null,
};

describe('ProcesosComponent', () => {
  let fixture: ComponentFixture<ProcesosComponent>;
  let permisos: { hasPermiso: ReturnType<typeof vi.fn> };
  let procesos: {
    iniciar: ReturnType<typeof vi.fn>;
    detalle: ReturnType<typeof vi.fn>;
    pendientes: ReturnType<typeof vi.fn>;
    historial: ReturnType<typeof vi.fn>;
    cancelar: ReturnType<typeof vi.fn>;
    reanudar: ReturnType<typeof vi.fn>;
  };
  let emision: { resumenBorradores: ReturnType<typeof vi.fn> };
  let envio: {
    lectivos: ReturnType<typeof vi.fn>;
    sedes: ReturnType<typeof vi.fn>;
    facultades: ReturnType<typeof vi.fn>;
  };

  const crear = async () => {
    TestBed.configureTestingModule({
      imports: [ProcesosComponent],
      providers: [
        provideRouter([]),
        { provide: ProcesosService, useValue: procesos },
        { provide: EmisionService, useValue: emision },
        { provide: EnvioService, useValue: envio },
        { provide: PermisosService, useValue: permisos },
      ],
    });
    fixture = TestBed.createComponent(ProcesosComponent);
    fixture.detectChanges();
    await fixture.whenStable();
  };

  beforeEach(() => {
    permisos = { hasPermiso: vi.fn(() => true) };
    procesos = {
      iniciar: vi.fn(() => of([proceso])),
      detalle: vi.fn(() => of({ proceso, estadoEmision: null, estadoDebitos: null, estadoMailing: null })),
      pendientes: vi.fn(() => of([])),
      historial: vi.fn(() => of([])),
      cancelar: vi.fn(() => of(proceso)),
      reanudar: vi.fn(() => of(proceso)),
    };
    emision = { resumenBorradores: vi.fn(() => of(resumen)) };
    envio = {
      lectivos: vi.fn(() => of([{ lectivoId: 37, nombre: '2026-2027' }])),
      sedes: vi.fn(() => of([{ geograficaId: 1, nombre: 'Central' }])),
      facultades: vi.fn(() => of([{ facultadId: 5, nombre: 'Ingeniería' }])),
    };
  });

  afterEach(() => {
    fixture?.destroy();
    vi.restoreAllMocks();
  });

  it('carga los alcances con borradores para el lectivo por defecto', async () => {
    await crear();

    const filas = fixture.nativeElement.querySelectorAll('tbody tr');
    expect(filas.length).toBe(2);
    expect(fixture.nativeElement.textContent).toContain('Ingeniería');
    expect(fixture.nativeElement.textContent).toContain('3');
    expect(emision.resumenBorradores).toHaveBeenCalledWith(37);
  });

  it('no permite iniciar sin selección', async () => {
    await crear();
    const boton = fixture.nativeElement.querySelector('.um-btn-primary') as HTMLButtonElement;
    expect(boton.disabled).toBe(true);
  });

  it('inicia un proceso por alcance seleccionado', async () => {
    await crear();
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    const componente = fixture.componentInstance;
    componente.alternar(resumen[0]);
    componente.alternar(resumen[1]);
    fixture.detectChanges();

    const boton = fixture.nativeElement.querySelector('.um-btn-primary') as HTMLButtonElement;
    expect(boton.disabled).toBe(false);
    boton.click();
    await fixture.whenStable();

    expect(procesos.iniciar).toHaveBeenCalledWith({
      lectivoId: 37,
      pares: [
        { facultadId: 5, geograficaId: 1 },
        { facultadId: 2, geograficaId: 5 },
      ],
      soloNoEnviadas: true,
      codigoBarras: false,
    });
  });
});
