import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { of } from 'rxjs';
import { MatriculadosComponent } from './matriculados.component';
import { MatriculadosService } from './matriculados.service';
import { API_URL } from '@tesoreria/shared-api';
import { Matriculado } from './matriculados.models';

describe('MatriculadosComponent', () => {
  let fixture: ReturnType<typeof TestBed.createComponent<MatriculadosComponent>>;
  let servicio: {
    getFacultades: ReturnType<typeof vi.fn>;
    getSedes: ReturnType<typeof vi.fn>;
    getGuaraniUbicaciones: ReturnType<typeof vi.fn>;
    getPropuestaTipos: ReturnType<typeof vi.fn>;
    getLectivos: ReturnType<typeof vi.fn>;
    getCarreras: ReturnType<typeof vi.fn>;
    search: ReturnType<typeof vi.fn>;
    calcularArancelLote: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    servicio = {
      getFacultades: vi.fn().mockReturnValue(of([{ responsableAcademica: 8, nombre: 'FCE', responsableAcademicaTipo: 1 }])),
      getSedes: vi.fn().mockReturnValue(of([{ ubicacion: 1, nombre: 'Mendoza' }])),
      getGuaraniUbicaciones: vi.fn().mockReturnValue(of([{ guaraniUbicacionId: 1001, ubicacion: 1, geograficaId: 1 }])),
      getPropuestaTipos: vi.fn().mockReturnValue(of([{ propuestaTipo: 200, descripcion: 'Grado' }])),
      getLectivos: vi.fn().mockReturnValue(of([{ anioAcademico: 2027, nombre: '2027' }])),
      getCarreras: vi.fn().mockReturnValue(
        of([{ propuesta: 28, responsableAcademica: 8, propuestaRel: { propuesta: 28, nombre: 'Lic. en Administración', propuestaTipo: 200 } }]),
      ),
      calcularArancelLote: vi.fn().mockReturnValue(
        of([
          {
            alumno: 49945,
            persona: 205530,
            semestre1: { curso: 1, cantidad: 6, cursa: 3, limite: 3, tipo: 'COMPLETO' },
            semestre2: { curso: 1, cantidad: 5, cursa: 2, limite: 3, tipo: 'PARCIAL' },
          },
        ]),
      ),
      search: vi.fn().mockReturnValue(
        of({
          responsableAcademicaId: 8,
          ubicacionId: 1,
          anioAcademico: 2027,
          total: 1,
          conMaterias: 1,
          sinMaterias: 0,
          alumnos: [
            {
              persona: 205530,
              documento: '48396723',
              apellido: 'HORMILLA FLORES',
              nombres: 'Armando Isaac',
              alumno: 49945,
              propuesta: 28,
              propuestaNombre: 'Lic. en Administración',
              propuestaTipo: 200,
              propuestaTipoNombre: 'Grado',
              planNombre: '2019',
              planVersionNombre: 'V1.2',
              sede: 'Mendoza',
              estado: 'MATRICULADO',
              fechaInscripcion: '2026-08-18',
              cantidadMaterias: 1,
              materias: [
                {
                  materia: 'ADMINISTRACIÓN I',
                  comision: 'MZ-A-06022019-101',
                  periodo: 'PRIMER_SEMESTRE',
                  periodoNombre: 'Semestre 1',
                  anioPlan: 1,
                  anioCursada: 1,
                  estado: 'A',
                  fechaInscripcion: '2026-02-10',
                },
              ],
            },
          ],
        }),
      ),
    };

    TestBed.configureTestingModule({
      imports: [MatriculadosComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: MatriculadosService, useValue: servicio },
        { provide: API_URL, useValue: 'http://localhost/api/tesoreria/core/auth' },
      ],
    });
    fixture = TestBed.createComponent(MatriculadosComponent);
    fixture.detectChanges();
  });

  it('carga los catálogos y arranca en el primer ciclo lectivo', () => {
    expect(fixture.nativeElement.textContent).toContain('Alumnos matriculados');
    expect(servicio.getFacultades).toHaveBeenCalled();
    expect(fixture.componentInstance.anioAcademico).toBe(2027);
  });

  it('busca con facultad, sede, ciclo y tipo de propuesta', () => {
    const component = fixture.componentInstance;
    component.responsableAcademicaId = 8;
    component.ubicacionId = 1;
    component.anioAcademico = 2027;
    component.propuestaTipo = 200;

    component.buscar();
    fixture.detectChanges();

    expect(servicio.search).toHaveBeenCalledWith({
      responsableAcademicaId: 8,
      ubicacionId: 1,
      anioAcademico: 2027,
      propuestaTipo: 200,
      propuesta: null,
      incluirPasivos: false,
    });
    expect(component.resultado?.total).toBe(1);
    expect(servicio.calcularArancelLote).toHaveBeenCalledWith({
      anioAcademico: 2027,
      responsableAcademicaId: 8,
      ubicacionId: 1,
      alumnos: [
        {
          alumno: 49945,
          persona: 205530,
          documento: '48396723',
          planVersion: undefined,
        },
      ],
    });
    expect(fixture.nativeElement.textContent).toContain('HORMILLA FLORES');
    expect(fixture.nativeElement.textContent).toContain('Arancel Sugerido');
    expect(fixture.nativeElement.textContent).toContain('S1 Completo / S2 Parcial');
  });

  it('no busca si no hay tipo ni carrera', () => {
    const component = fixture.componentInstance;
    component.responsableAcademicaId = 8;
    component.ubicacionId = 1;
    component.anioAcademico = 2027;

    component.buscar();

    expect(servicio.search).not.toHaveBeenCalled();
    expect(component.errorMessage).toContain('al menos un tipo o carrera');
  });

  it('limpia la tabla al cambiar un filtro', () => {
    const component = fixture.componentInstance;
    component.responsableAcademicaId = 8;
    component.ubicacionId = 1;
    component.anioAcademico = 2027;
    component.propuestaTipo = 200;
    component.buscar();
    fixture.detectChanges();

    expect(component.resultado).not.toBeNull();

    component.onSedeChange();

    expect(component.resultado).toBeNull();
  });

  it('muestra Completo cuando ambos semestres son completos', () => {
    const component = fixture.componentInstance;
    component.arancelPorAlumno.set(1, {
      alumno: 1,
      semestre1: { tipo: 'COMPLETO' },
      semestre2: { tipo: 'COMPLETO' },
    });

    expect(component.arancelSugerido({ alumno: 1 } as Matriculado)).toBe('Completo');
  });

  it('muestra el año de la carrera en el detalle de la materia', () => {
    const component = fixture.componentInstance;
    component.responsableAcademicaId = 8;
    component.ubicacionId = 1;
    component.anioAcademico = 2027;
    component.propuestaTipo = 200;
    component.buscar();
    fixture.detectChanges();

    component.toggle(component.resultado!.alumnos[0]);
    fixture.detectChanges();

    const celdas = fixture.nativeElement.querySelectorAll('table.um-table table.um-table tbody tr td');
    expect(fixture.nativeElement.textContent).toContain('Fecha de inscripción (alumno)');
    expect(fixture.nativeElement.textContent).toContain('Fecha de inscripción (materia)');
    expect(fixture.nativeElement.textContent).toContain('Año de la carrera');
    expect(fixture.nativeElement.textContent).toContain('18/08/2026');
    expect(celdas[3].textContent.trim()).toBe('10/02/2026');
    expect(celdas[4].textContent.trim()).toBe('1');
  });
});
