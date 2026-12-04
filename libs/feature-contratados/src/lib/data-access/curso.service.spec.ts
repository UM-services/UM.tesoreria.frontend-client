import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_URL } from '@tesoreria/shared-api';
import { beforeEach, describe, expect, it } from 'vitest';
import { CursoService } from './curso.service';

/**
 * Contrato del catálogo de cursos: sin filtro se consulta por GET y con filtro por POST de
 * palabras (misma semántica que el legacy), siempre contra tesorería-core. El test falla si
 * alguien vuelve a apuntar el navegador a haberes o cambia el origen a un valor hardcodeado.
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
      ],
    });
    service = TestBed.inject(CursoService);
    http = TestBed.inject(HttpTestingController);
  });

  it('lista cursos de la facultad y sede sin filtro', () => {
    service.cursos(1, 2, '').subscribe();

    const request = http.expectOne('/api/tesoreria/core/contratado/catalogo/curso/1/2');
    expect(request.request.method).toBe('GET');
    request.flush([]);
  });

  it('busca cursos por palabras', () => {
    service.cursos(1, 2, '  analisis   matematico ').subscribe();

    const request = http.expectOne('/api/tesoreria/core/contratado/catalogo/curso/1/2/buscar');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(['analisis', 'matematico']);
    request.flush([]);
  });

  it('lista los cargos desde el catálogo de tesorería', () => {
    service.cargos().subscribe();

    const request = http.expectOne('/api/tesoreria/core/contratado/catalogo/cargotipo');
    expect(request.request.method).toBe('GET');
    request.flush([{ cargoTipoId: 1, nombre: 'Titular', aCargo: 0 }]);
  });

  it('agrega una asignación por contrato en todos los períodos', () => {
    service.agregar(9, 5, 3, 6).subscribe();

    const request = http.expectOne('/api/tesoreria/core/contratotool/savecurso/9/5/3/6');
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
