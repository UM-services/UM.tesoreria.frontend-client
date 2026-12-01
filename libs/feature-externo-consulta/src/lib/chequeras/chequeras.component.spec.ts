import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LOCALE_ID, signal } from '@angular/core';
import { registerLocaleData } from '@angular/common';
import localeEsAr from '@angular/common/locales/es-AR';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { NEVER, of } from 'rxjs';
import { AuthService, PermisosService } from '@tesoreria/shared-api';
import { ChequerasComponent } from './chequeras.component';
import { ChequeraEstado } from './chequeras.models';
import { ChequerasService } from './chequeras.service';

registerLocaleData(localeEsAr);

const chequeras: ChequeraEstado[] = [
  {
    chequeraId: 1,
    facultadId: 1,
    facultad: 'Ingeniería',
    tipoChequeraId: 2,
    tipoChequera: 'Grado',
    chequeraSerieId: 100,
    personaId: 30123456,
    documentoId: 1,
    titular: 'PEREZ, Juan',
    lectivoId: 30,
    geograficaId: 1,
    alternativaId: 1,
    becaPorcentaje: 0.5,
    hpum: true,
    importeDeuda: 245300,
    cuotasDeuda: 3,
    estadoDeuda: 'CON_DEUDA_VENCIDA',
  },
];

const texto = (fixture: ComponentFixture<unknown>) =>
  (fixture.nativeElement as HTMLElement).textContent
    ?.replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ') ?? '';

describe('ChequerasComponent', () => {
  let fixture: ComponentFixture<ChequerasComponent>;
  let servicio: Record<string, ReturnType<typeof vi.fn>>;

  const crear = async (
    facultades = [
      { userId: 7, facultadId: 1, facultad: { facultadId: 1, nombre: 'Ingeniería' } },
      { userId: 7, facultadId: 2, facultad: { facultadId: 2, nombre: 'Derecho' } },
    ],
  ) => {
    servicio = {
      facultadesUsuario: vi.fn().mockReturnValue(of(facultades)),
      sedesUsuario: vi
        .fn()
        .mockReturnValue(
          of([{ userId: 7, geograficaId: 1, geografica: { geograficaId: 1, nombre: 'Centro' } }]),
        ),
      clasesUsuario: vi.fn().mockReturnValue(
        of([
          {
            userId: 7,
            claseChequeraId: 5,
            claseChequera: { claseChequeraId: 5, nombre: 'Grado' },
          },
        ]),
      ),
      documentos: vi.fn().mockReturnValue(of([{ documentoId: 1, nombre: 'DNI' }])),
      lectivos: vi.fn().mockReturnValue(of([{ lectivoId: 30, nombre: '2026' }])),
      chequerasPorUsuario: vi.fn().mockReturnValue(of({ content: chequeras, totalElements: 1 })),
      chequeraPorNumero: vi.fn(),
      chequerasPorSerie: vi.fn(),
      estado: vi.fn().mockReturnValue(NEVER),
      deuda: vi.fn().mockReturnValue(NEVER),
      materiasInscriptas: vi.fn().mockReturnValue(NEVER),
    };
    TestBed.configureTestingModule({
      imports: [ChequerasComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ChequerasService, useValue: servicio },
        { provide: AuthService, useValue: { currentUserSignal: signal({ userId: 7 }) } },
        { provide: PermisosService, useValue: { hasPermisoSignal: () => signal(false) } },
        { provide: ActivatedRoute, useValue: { snapshot: { data: {} } } },
        { provide: LOCALE_ID, useValue: 'es-AR' },
      ],
    });
    fixture = TestBed.createComponent(ChequerasComponent);
    fixture.detectChanges();
    await fixture.whenStable();
  };

  const escribirDni = async (valor: string) => {
    const input = fixture.nativeElement.querySelector('#documentoNumero') as HTMLInputElement;
    input.value = valor;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    return input;
  };

  const buscar = async () => {
    (fixture.nativeElement.querySelector('form') as HTMLFormElement).dispatchEvent(
      new Event('submit', { cancelable: true }),
    );
    await fixture.whenStable();
  };

  beforeEach(() => TestBed.resetTestingModule());

  it('muestra el formulario y la indicación antes de buscar', async () => {
    await crear();
    expect(texto(fixture)).toContain('Busque al alumno por documento');
    expect(fixture.nativeElement.querySelector('#facultadSelect')).not.toBeNull();
  });

  it('limpia puntos y espacios al pegar el documento', async () => {
    await crear();
    const input = await escribirDni('30.123.456');
    expect(input.value).toBe('30123456');
  });

  it('busca y muestra titular, deuda y la chequera seleccionable', async () => {
    await crear();
    await escribirDni('30123456');
    await buscar();

    expect(servicio['chequerasPorUsuario']).toHaveBeenCalledWith(7, 30, '30123456', 1, 0);
    const contenido = texto(fixture);
    expect(contenido).toContain('PEREZ, Juan');
    expect(contenido).toContain('$ 245.300,00');
    expect(contenido).toContain('Con deuda');
    const lista = fixture.nativeElement.querySelector(
      '[aria-label="Chequeras de la persona"]',
    ) as HTMLElement;
    expect(lista.querySelectorAll('button').length).toBe(1);
    expect(lista.textContent).toContain('1/2/100');
    expect(lista.textContent?.replace(/\s+/g, ' ')).toContain('Beca: 50%');
    expect(lista.textContent).toContain('HPUM');
  });

  it('no muestra la insignia HPUM cuando la chequera no es HPUM', async () => {
    await crear();
    servicio['chequerasPorUsuario'].mockReturnValue(
      of({ content: [{ ...chequeras[0], hpum: false }], totalElements: 1 }),
    );
    await escribirDni('30123456');
    await buscar();

    const lista = fixture.nativeElement.querySelector(
      '[aria-label="Chequeras de la persona"]',
    ) as HTMLElement;
    expect(lista.textContent).not.toContain('HPUM');
  });

  it('muestra las cuotas en contexto al elegir la chequera', async () => {
    await crear();
    await escribirDni('30123456');
    await buscar();

    const boton = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((b) => b.textContent?.includes('Ver cuotas'));
    boton?.click();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('app-chequera-detalle-modal')).not.toBeNull();
    expect(texto(fixture)).toContain('Beca: 50%');
    expect(boton?.getAttribute('aria-pressed')).toBe('true');
    expect(servicio['estado']).toHaveBeenCalledWith(chequeras[0]);
  });

  it('cambia el detalle al seleccionar otra chequera del listado', async () => {
    await crear();
    const segunda = {
      ...chequeras[0],
      chequeraId: 2,
      chequeraSerieId: 200,
      tipoChequera: 'Posgrado',
    };
    servicio['chequerasPorUsuario'].mockReturnValue(
      of({ content: [chequeras[0], segunda], totalElements: 2 }),
    );
    await escribirDni('30123456');
    await buscar();

    const lista = fixture.nativeElement.querySelector(
      '[aria-label="Chequeras de la persona"]',
    ) as HTMLElement;
    const botones = lista.querySelectorAll('button');
    expect(botones.length).toBe(2);
    const botonPosgrado = Array.from(botones).find((boton) =>
      boton.textContent?.includes('Posgrado'),
    );
    botonPosgrado?.click();
    await fixture.whenStable();

    expect(botonPosgrado?.getAttribute('aria-pressed')).toBe('true');
    expect(servicio['estado']).toHaveBeenCalledWith(segunda);
  });

  it('muestra el número de chequera como facultad/tipo/serie', async () => {
    await crear();
    await escribirDni('30123456');
    await buscar();
    expect(texto(fixture)).toContain('1/2/100');
  });

  it('busca personas por palabras con el buscador compartido y elige con el teclado', async () => {
    await crear();
    const http = TestBed.inject(HttpTestingController);
    const input = fixture.nativeElement.querySelector('#personaNombre') as HTMLInputElement;
    input.value = 'pere';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    let respondida = false;
    await vi.waitFor(
      () => {
        if (respondida) {
          return;
        }
        const peticiones = http.match((r) => r.url.endsWith('/persona/search'));
        expect(peticiones.length).toBe(1);
        // Como en el VB6: la cadena se parte en palabras y se envía como array.
        expect(peticiones[0].request.method).toBe('POST');
        expect(peticiones[0].request.body).toEqual(['pere']);
        peticiones[0].flush([
          { uniqueId: 12, personaId: 30123456, documentoId: 1, apellido: 'PEREZ', nombre: 'Juan' },
          { uniqueId: 13, personaId: 28999111, documentoId: 1, apellido: 'PEREYRA', nombre: 'Ana' },
        ]);
        respondida = true;
      },
      { timeout: 3000 },
    );
    await fixture.whenStable();

    expect(input.getAttribute('aria-expanded')).toBe('true');
    expect(
      fixture.nativeElement.querySelectorAll('[role="option"]:not([aria-disabled])').length,
    ).toBe(2);

    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
    fixture.detectChanges();
    expect(input.getAttribute('aria-activedescendant')).toBe('personaNombre-opcion-1');

    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', cancelable: true }));
    await fixture.whenStable();

    // fillPersona + buscar: el store recibe la persona elegida del buscador.
    expect(servicio['chequerasPorUsuario']).toHaveBeenCalledWith(7, 30, '30123456', 1, 0);
    expect(fixture.nativeElement.querySelector('[role="listbox"]')).toBeNull();
  });

  it('con una sola facultad la muestra como texto, sin select', async () => {
    await crear([{ userId: 7, facultadId: 1, facultad: { facultadId: 1, nombre: 'Ingeniería' } }]);
    expect(fixture.nativeElement.querySelector('#facultadSelect')).toBeNull();
    expect(texto(fixture)).toContain('Ingeniería');
  });

  it('sin facultades asignadas explica el motivo y no muestra el formulario', async () => {
    await crear([]);
    expect(texto(fixture)).toContain('Su usuario no tiene facultades asignadas');
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
  });
});