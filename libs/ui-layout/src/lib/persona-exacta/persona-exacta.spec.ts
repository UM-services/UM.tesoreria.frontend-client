import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PersonaBusqueda } from '../buscador-persona/persona-busqueda';
import { PersonaExactaComponent } from './persona-exacta';

@Component({
  standalone: true,
  imports: [PersonaExactaComponent],
  template: `<ui-persona-exacta [(documento)]="documento" />`,
})
class HostDocumentoComponent {
  readonly documento = signal('');
}

const FILA_COMPLETA = {
  uniqueId: 28974,
  personaId: 35512369,
  documentoId: 1,
  apellido: 'AMICI PEREZ DELLEPIANE',
  nombre: 'Bruno William',
  cuit: '20-35512369-4',
  cbu: '0000000123456789012345',
  password: 'hash',
  search: '35512369 AMICI PEREZ DELLEPIANE Bruno William',
};

function entrada(fixture: ComponentFixture<unknown>): HTMLInputElement {
  return fixture.nativeElement.querySelector('input') as HTMLInputElement;
}

function escribir(fixture: ComponentFixture<unknown>, texto: string): void {
  const input = entrada(fixture);
  input.value = texto;
  input.dispatchEvent(new Event('input'));
  fixture.detectChanges();
}

function enter(fixture: ComponentFixture<unknown>): void {
  entrada(fixture).dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', cancelable: true }));
  fixture.detectChanges();
}

function salir(fixture: ComponentFixture<unknown>): void {
  entrada(fixture).dispatchEvent(new Event('blur'));
  fixture.detectChanges();
}

describe('PersonaExactaComponent', () => {
  let fixture: ComponentFixture<PersonaExactaComponent>;
  let http: HttpTestingController;
  let emitidas: PersonaBusqueda[];

  const crear = () => {
    fixture = TestBed.createComponent(PersonaExactaComponent);
    fixture.detectChanges();
    http = TestBed.inject(HttpTestingController);
    emitidas = [];
    fixture.componentInstance.seleccionada.subscribe((persona) => emitidas.push(persona));
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [PersonaExactaComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
  });

  afterEach(() => http.verify());

  it('resuelve la persona por documento con un solo GET al presionar ENTER', () => {
    crear();
    escribir(fixture, '35512369');
    enter(fixture);

    const peticion = http.expectOne((r) => r.url.endsWith('/persona/bypersonaId/35512369'));
    expect(peticion.request.method).toBe('GET');
    peticion.flush(FILA_COMPLETA);
    fixture.detectChanges();

    expect(emitidas).toEqual([
      {
        uniqueId: 28974,
        personaId: '35512369',
        documentoId: 1,
        apellido: 'AMICI PEREZ DELLEPIANE',
        nombre: 'Bruno William',
        cuit: '20-35512369-4',
      },
    ]);
    expect(entrada(fixture).value).toBe('35512369');
  });

  it('también busca al salir del campo', () => {
    crear();
    escribir(fixture, '35512369');
    salir(fixture);

    http.expectOne((r) => r.url.endsWith('/persona/bypersonaId/35512369')).flush(FILA_COMPLETA);

    expect(emitidas.length).toBe(1);
  });

  it('no repite el GET con el blur inmediato después de ENTER', () => {
    crear();
    escribir(fixture, '35512369');
    enter(fixture);
    http.expectOne((r) => r.url.endsWith('/persona/bypersonaId/35512369')).flush(FILA_COMPLETA);

    salir(fixture);

    expect(http.match(() => true).length).toBe(0);
    expect(emitidas.length).toBe(1);
  });

  it('no consulta con el campo vacío ni con texto no numérico', () => {
    crear();

    enter(fixture);
    expect(http.match(() => true).length).toBe(0);
    expect(fixture.componentInstance.error()).toBeNull();

    escribir(fixture, '35a123');
    enter(fixture);
    expect(http.match(() => true).length).toBe(0);
    expect(fixture.componentInstance.error()).toBe('El documento debe contener sólo números.');
  });

  it('avisa cuando el documento no existe (400) sin emitir selección', () => {
    crear();
    escribir(fixture, '99999999');
    enter(fixture);

    http
      .expectOne((r) => r.url.endsWith('/persona/bypersonaId/99999999'))
      .flush({ message: 'Persona no encontrada' }, { status: 400, statusText: 'Bad Request' });
    fixture.detectChanges();

    expect(emitidas).toEqual([]);
    expect(fixture.componentInstance.error()).toBe(
      'No existe una persona con el documento 99999999.',
    );
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'No existe una persona con el documento 99999999.',
    );
  });

  it('avisa con un mensaje genérico ante un error inesperado', () => {
    crear();
    escribir(fixture, '35512369');
    enter(fixture);

    http
      .expectOne((r) => r.url.endsWith('/persona/bypersonaId/35512369'))
      .flush({}, { status: 500, statusText: 'Server Error' });

    expect(emitidas).toEqual([]);
    expect(fixture.componentInstance.error()).toBe(
      'No se pudo buscar la persona por documento. Reintentá.',
    );
  });

  it('descarta la respuesta vieja si se busca otro documento antes de que responda', () => {
    crear();

    escribir(fixture, '35512369');
    enter(fixture);
    const primera = http.expectOne((r) => r.url.endsWith('/persona/bypersonaId/35512369'));

    escribir(fixture, '30123456');
    enter(fixture);
    const segunda = http.expectOne((r) => r.url.endsWith('/persona/bypersonaId/30123456'));

    segunda.flush({ ...FILA_COMPLETA, uniqueId: 2, personaId: 30123456, apellido: 'PEREZ' });
    primera.flush(FILA_COMPLETA);
    fixture.detectChanges();

    expect(emitidas).toEqual([
      {
        uniqueId: 2,
        personaId: '30123456',
        documentoId: 1,
        apellido: 'PEREZ',
        nombre: 'Bruno William',
        cuit: '20-35512369-4',
      },
    ]);
    expect(entrada(fixture).value).toBe('30123456');
  });

  it('sincroniza el campo con la persona elegida en el buscador sin volver a consultar', () => {
    crear();
    fixture.componentRef.setInput('persona', {
      uniqueId: 1,
      personaId: '49024730',
      documentoId: 1,
      apellido: 'González',
      nombre: 'Manuel',
      cuit: '20490247301',
    });
    fixture.detectChanges();

    expect(entrada(fixture).value).toBe('49024730');

    salir(fixture);
    expect(http.match(() => true).length).toBe(0);
  });

  it('emite documentoChange mientras se tipea, antes de resolver la persona', () => {
    const hostFixture = TestBed.createComponent(HostDocumentoComponent);
    http = TestBed.inject(HttpTestingController);
    hostFixture.detectChanges();

    const input = hostFixture.nativeElement.querySelector('input') as HTMLInputElement;
    input.value = '3551';
    input.dispatchEvent(new Event('input'));
    hostFixture.detectChanges();

    expect(hostFixture.componentInstance.documento()).toBe('3551');
  });

  it('refleja el documento escrito desde la pantalla sin disparar el GET', () => {
    crear();
    fixture.componentRef.setInput('documento', '30123456');
    fixture.detectChanges();

    expect(entrada(fixture).value).toBe('30123456');
    expect(http.match(() => true).length).toBe(0);
  });
});
