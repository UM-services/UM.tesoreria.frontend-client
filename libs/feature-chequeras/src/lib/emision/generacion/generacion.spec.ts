import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal, WritableSignal } from '@angular/core';
import { AuthService, LoginResponse, PermisosService } from '@tesoreria/shared-api';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EntregaService } from '../data-access/entrega.service';
import { GeneracionService } from './data-access/generacion.service';
import { GeneracionBorradoresComponent } from './generacion';

const padron = [
  {
    chequeraId: 10,
    personaId: 49024730,
    documentoId: 1,
    personaNombre: 'Pérez, Ana',
    facultadId: 5,
    tipoChequeraId: 2,
    tipoChequeraNombre: 'Grado',
    claseChequeraId: 1,
    claseChequeraNombre: 'Grado',
    chequeraSerieId: 100,
    cursoId: 2,
    arancelTipoId: 1,
    arancelTipoNombre: 'Base',
    alternativaId: 1,
    enviado: 0,
    borradorAbiertoId: null,
  },
];

const jobBorradores = {
  jobId: 42,
  etapa: 'BORRADORES',
  jobOrigenId: null,
  lectivoId: 38,
  facultadId: 5,
  geograficaId: 1,
  claseChequeraId: null,
  tipoChequeraId: null,
  soloNoEnviadas: true,
  forzarDeuda: false,
  motivoOverride: null,
  estado: 'COMPLETADO',
  totalTareas: 1,
  tareasOk: 1,
  tareasOmitidas: 0,
  tareasError: 0,
  tareasPendientes: 0,
  usuarioId: null,
  usuarioLogin: null,
  iniciado: null,
  finalizado: null,
  mensaje: null,
  ultimaChequeraId: null,
};

const tareaBorrador = {
  tareaId: 1,
  chequeraId: 10,
  personaId: 49024730,
  documentoId: 1,
  facultadId: 5,
  tipoChequeraId: 2,
  chequeraSerieId: 100,
  cursoId: 2,
  personaNombre: 'Pérez, Ana',
  borradorId: 55,
  estado: 'BORRADOR_CREADO',
  codigo: null,
  mensaje: null,
  finalizado: null,
};

describe('GeneracionBorradoresComponent', () => {
  let fixture: ComponentFixture<GeneracionBorradoresComponent>;
  let permisos: { hasPermiso: ReturnType<typeof vi.fn> };
  let auth: {
    currentUserSignal: WritableSignal<LoginResponse>;
    whenPerfilListo: ReturnType<typeof vi.fn>;
  };
  let entrega: { descargarBorrador: ReturnType<typeof vi.fn> };
  let servicio: Record<string, ReturnType<typeof vi.fn>>;

  const crear = async () => {
    TestBed.configureTestingModule({
      imports: [GeneracionBorradoresComponent],
      providers: [
        provideRouter([]),
        { provide: GeneracionService, useValue: servicio },
        { provide: EntregaService, useValue: entrega },
        { provide: PermisosService, useValue: permisos },
        { provide: AuthService, useValue: auth },
      ],
    });
    fixture = TestBed.createComponent(GeneracionBorradoresComponent);
    fixture.detectChanges();
    await fixture.whenStable();
  };

  const esperarPolling = async () => {
    await new Promise((resolve) => setTimeout(resolve, 10));
    fixture.detectChanges();
    await fixture.whenStable();
  };

  beforeEach(() => {
    permisos = { hasPermiso: vi.fn().mockReturnValue(true) };
    const usuario = {
      token: 'jwt',
      userId: 1,
      nombre: 'Operador',
      sede: 'Centro',
      geograficaId: 1,
      administrador: 0,
    } as LoginResponse;
    auth = {
      currentUserSignal: signal(usuario),
      whenPerfilListo: vi.fn().mockReturnValue(of(usuario)),
    };

    entrega = { descargarBorrador: vi.fn() };
    servicio = {
      lectivos: vi.fn().mockReturnValue(of([{ lectivoId: 38, nombre: 'Lectivo 2026 - 2027' }])),
      sedes: vi.fn().mockReturnValue(of([{ geograficaId: 1, nombre: 'Centro' }])),
      facultades: vi.fn().mockReturnValue(of([{ facultadId: 5, nombre: 'Ingeniería' }])),
      clases: vi.fn().mockReturnValue(of([{ claseChequeraId: 1, nombre: 'Grado' }])),
      preview: vi.fn().mockReturnValue(of(padron)),
      iniciarBorradores: vi.fn().mockReturnValue(of({ ...jobBorradores, estado: 'PENDIENTE' })),
      iniciarEmision: vi.fn().mockReturnValue(
        of({
          ...jobBorradores,
          jobId: 43,
          etapa: 'EMISION',
          jobOrigenId: 42,
          estado: 'PENDIENTE',
        }),
      ),
      iniciarEmisionDirecta: vi.fn().mockReturnValue(of({ ...jobBorradores, etapa: 'EMISION' })),
      job: vi.fn().mockReturnValue(of({ job: jobBorradores, tareas: [tareaBorrador] })),
      cancelar: vi.fn().mockReturnValue(of(jobBorradores)),
    };
  });

  it('los filtros son selects alimentados por el servicio', async () => {
    await crear();

    const elemento = fixture.nativeElement as HTMLElement;
    for (const id of [
      'generacionLectivo',
      'generacionSede',
      'generacionFacultad',
      'generacionClase',
    ]) {
      const control = elemento.querySelector(`#${id}`);
      expect(control?.tagName).toBe('SELECT');
      expect(control?.querySelectorAll('option').length).toBeGreaterThan(0);
    }
    expect(servicio['lectivos']).toHaveBeenCalled();
    expect(servicio['sedes']).toHaveBeenCalled();
    expect(servicio['facultades']).toHaveBeenCalled();
    expect(servicio['clases']).toHaveBeenCalled();
    expect(elemento.querySelectorAll('input[type="number"]').length).toBe(0);
  });

  it('revisa el padrón y genera los borradores', async () => {
    vi.spyOn(globalThis, 'confirm').mockReturnValue(true);
    await crear();

    const buscar = [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')].find(
      (b) => b.textContent?.includes('Revisar padrón'),
    ) as HTMLButtonElement;
    buscar.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(servicio['preview']).toHaveBeenCalledWith({
      lectivoId: 38,
      facultadId: 5,
      geograficaId: 1,
      claseChequeraId: null,
      tipoChequeraId: null,
      soloNoEnviadas: true,
      chequeraSerieIds: null,
    });

    const generar = [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')].find(
      (b) => b.textContent?.includes('Generar borradores'),
    ) as HTMLButtonElement;
    generar.click();
    fixture.detectChanges();
    await fixture.whenStable();
    await esperarPolling();

    expect(servicio['iniciarBorradores']).toHaveBeenCalled();
    expect(servicio['job']).toHaveBeenCalledWith(42);
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('Pérez, Ana');
    expect(texto).toContain('Emitir');
  });

  it('emite los borradores del job con la selección y el override', async () => {
    vi.spyOn(globalThis, 'confirm').mockReturnValue(true);
    await crear();

    const buscar = [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')].find(
      (b) => b.textContent?.includes('Revisar padrón'),
    ) as HTMLButtonElement;
    buscar.click();
    fixture.detectChanges();
    await fixture.whenStable();

    const generar = [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')].find(
      (b) => b.textContent?.includes('Generar borradores'),
    ) as HTMLButtonElement;
    generar.click();
    fixture.detectChanges();
    await fixture.whenStable();
    await esperarPolling();

    fixture.componentInstance.forzarDeuda.set(true);
    fixture.componentInstance.motivoOverride.set('Autorización de secretaría');
    fixture.componentInstance.toggleBorrador(55);
    fixture.componentInstance.emitir();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(servicio['iniciarEmision']).toHaveBeenCalledWith(42, {
      borradorIds: [55],
      forzarDeuda: true,
      motivoOverride: 'Autorización de secretaría',
    });
  });
});
