import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_URL } from '@tesoreria/shared-api';
import { MatriculadosService } from './matriculados.service';

describe('MatriculadosService', () => {
  let service: MatriculadosService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: 'http://localhost/api/tesoreria/core/auth' },
      ],
    });
    service = TestBed.inject(MatriculadosService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('consulta los matriculados con el filtro compuesto por body', () => {
    let resultado: unknown = null;
    service
      .search({
        responsableAcademicaId: 8,
        ubicacionId: 1,
        anioAcademico: 2027,
        propuestaTipo: 200,
        propuesta: 28,
        incluirPasivos: false,
      })
      .subscribe((value) => (resultado = value));

    const req = http.expectOne((request) => request.url.endsWith('/guarani/matriculados/search'));
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      responsableAcademicaId: 8,
      ubicacionId: 1,
      anioAcademico: 2027,
      propuestaTipo: 200,
      propuesta: 28,
      incluirPasivos: false,
    });
    req.flush({ total: 0, alumnos: [] });
    expect(resultado).toEqual({ total: 0, alumnos: [] });
  });

  it('consulta el catálogo de ciclos lectivos', () => {
    let resultado: unknown = null;
    service.getLectivos().subscribe((value) => (resultado = value));

    const req = http.expectOne((request) => request.url.endsWith('/guarani/matriculados/lectivos'));
    expect(req.request.method).toBe('GET');
    req.flush([{ anioAcademico: 2027, nombre: '2027' }]);
    expect(resultado).toEqual([{ anioAcademico: 2027, nombre: '2027' }]);
  });

  it('consulta las carreras de la facultad', () => {
    let resultado: unknown = null;
    service.getCarreras(8).subscribe((value) => (resultado = value));

    const req = http.expectOne((request) =>
      request.url.endsWith('/guarani/propuestaResponsableAcademica/responsableAcademica/8'),
    );
    expect(req.request.method).toBe('GET');
    req.flush([{ propuesta: 28, responsableAcademica: 8 }]);
    expect(resultado).toEqual([{ propuesta: 28, responsableAcademica: 8 }]);
  });
});
