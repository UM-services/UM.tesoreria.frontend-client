import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_URL, HABERES_API_URL } from '@tesoreria/shared-api';
import { beforeEach, describe, expect, it } from 'vitest';
import { CursoService } from './curso.service';

/**
 * Contrato del catálogo de cursos: sin filtro se consulta haberes-core por GET y con filtro
 * por POST de palabras (misma semántica que el legacy). El test falla si alguien cambia el
 * origen del catálogo a un valor hardcodeado.
 */
describe('CursoService', () => {
  let service: CursoService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: '/api/tesoreria/core/auth' },
        { provide: HABERES_API_URL, useValue: '/api/haberes/core' },
      ],
    });
    service = TestBed.inject(CursoService);
    http = TestBed.inject(HttpTestingController);
  });

  it('lista cursos de haberes sin filtro', () => {
    service.cursos(1, 2, '').subscribe();

    const request = http.expectOne('/api/haberes/core/curso/geograficasinfiltro/1/2');
    expect(request.request.method).toBe('GET');
    request.flush([]);
  });

  it('busca cursos por palabras contra haberes', () => {
    service.cursos(1, 2, '  analisis   matematico ').subscribe();

    const request = http.expectOne('/api/haberes/core/curso/geografica/1/2');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(['analisis', 'matematico']);
    request.flush([]);
  });

  it('lista los cargos desde haberes', () => {
    service.cargos().subscribe();

    const request = http.expectOne('/api/haberes/core/cargotipo/');
    expect(request.request.method).toBe('GET');
    request.flush([{ cargoTipoId: 1, nombre: 'Titular', aCargo: 0 }]);
  });

  it('agrega una asignación por contrato en todos los períodos', () => {
    service.agregar(9, 5, 3, 6).subscribe();

    const request = http.expectOne(
      '/api/tesoreria/core/contratotool/savecurso/9/5/3/6',
    );
    expect(request.request.method).toBe('GET');
    request.flush(true);
  });

  it('elimina el curso del contrato', () => {
    service.eliminar(44).subscribe();

    const request = http.expectOne('/api/tesoreria/core/contratotool/deleteCurso/44');
    expect(request.request.method).toBe('DELETE');
    request.flush(null);
  });
});
