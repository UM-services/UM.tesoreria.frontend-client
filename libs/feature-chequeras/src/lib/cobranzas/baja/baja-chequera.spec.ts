import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { API_URL } from '@tesoreria/shared-api';
import { beforeEach, describe, expect, it } from 'vitest';
import { BajaChequeraComponent } from './baja-chequera';

describe('BajaChequeraComponent · búsqueda por documento', () => {
  let component: BajaChequeraComponent;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: API_URL, useValue: '/api/tesoreria/core/auth' },
      ],
    });
    component = TestBed.createComponent(BajaChequeraComponent).componentInstance;
    http = TestBed.inject(HttpTestingController);
  });

  it('no consulta si el documento está vacío', () => {
    component.documento.set('  ');
    component.buscarPorDocumento();

    http.expectNone(() => true);
    expect(component.error()).toBe('Ingresá un número de documento.');
  });

  it('encuentra la persona por documento y carga sus chequeras', () => {
    component.documento.set('45.719.365');
    component.buscarPorDocumento();

    http
      .expectOne('/api/tesoreria/core/persona/bypersonaId/45719365')
      .flush({ uniqueId: 7, personaId: 45719365, documentoId: 1, apellido: 'Pérez', nombre: 'Ana' });
    http.expectOne('/api/tesoreria/core/chequeraSerie/personaextended/45719365/1').flush([]);

    expect(component.persona()?.apellido).toBe('Pérez');
    expect(component.texto()).toBe('Pérez, Ana');
    expect(component.error()).toBeNull();
  });

  it('informa cuando no existe la persona', () => {
    component.documento.set('999');
    component.buscarPorDocumento();

    http
      .expectOne('/api/tesoreria/core/persona/bypersonaId/999')
      .flush('x', { status: 400, statusText: 'Bad Request' });

    expect(component.persona()).toBeNull();
    expect(component.error()).toBe('No se encontró una persona con el documento 999.');
    expect(component.cargando()).toBe(false);
  });

  it('completa el documento al elegir la persona por nombre', () => {
    component.elegirPersona({
      uniqueId: 7,
      personaId: '45719365',
      documentoId: 1,
      apellido: 'Pérez',
      nombre: 'Ana',
    } as never);

    http.expectOne('/api/tesoreria/core/chequeraSerie/personaextended/45719365/1').flush([]);

    expect(component.documento()).toBe('45719365');
  });
});