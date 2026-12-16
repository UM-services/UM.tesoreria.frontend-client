import { TestBed } from '@angular/core/testing';
import { signal, WritableSignal } from '@angular/core';
import { AuthService, LoginResponse } from '@tesoreria/shared-api';
import { Subject, of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ConsultasCatalogosService } from './consultas-catalogos.service';
import { ConsultasService } from './consultas.service';

describe('ConsultasCatalogosService', () => {
  let perfil$: Subject<LoginResponse | null>;
  let usuarioSignal: WritableSignal<LoginResponse | null>;
  let auth: {
    currentUserSignal: WritableSignal<LoginResponse | null>;
    whenPerfilListo: ReturnType<typeof vi.fn>;
  };
  let servicio: {
    facultades: ReturnType<typeof vi.fn>;
    sedes: ReturnType<typeof vi.fn>;
    lectivos: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    perfil$ = new Subject<LoginResponse | null>();
    usuarioSignal = signal<LoginResponse | null>(null);
    auth = {
      currentUserSignal: usuarioSignal,
      whenPerfilListo: vi.fn().mockReturnValue(perfil$.asObservable()),
    };
    servicio = {
      facultades: vi.fn().mockReturnValue(of([{ facultadId: 10, nombre: 'Ingeniería' }])),
      sedes: vi.fn().mockReturnValue(
        of([
          { geograficaId: 1, nombre: 'Mendoza' },
          { geograficaId: 5, nombre: 'Rio Cuarto' },
        ]),
      ),
      lectivos: vi.fn().mockReturnValue(of([{ lectivoId: 37, nombre: 'Lectivo 2026 - 2027' }])),
    };

    TestBed.configureTestingModule({
      providers: [
        ConsultasCatalogosService,
        { provide: ConsultasService, useValue: servicio },
        { provide: AuthService, useValue: auth },
      ],
    });
  });

  it('espera el perfil y resuelve la sede asignada al usuario bloqueado', () => {
    const catalogos = TestBed.inject(ConsultasCatalogosService);
    let listo = false;
    catalogos.cargar().subscribe(() => {
      listo = true;
    });

    expect(listo).toBe(false);
    expect(servicio.sedes).not.toHaveBeenCalled();

    const usuario = {
      token: 'jwt',
      userId: 20,
      nombre: 'Martín Gigena',
      sede: 'Rio Cuarto',
      geograficaId: 5,
      administrador: 0,
    } as LoginResponse;
    usuarioSignal.set(usuario);
    perfil$.next(usuario);

    expect(listo).toBe(true);
    expect(catalogos.sedeBloqueada()).toBe(true);
    expect(catalogos.sedeUsuario()).toBe(5);
  });

  it('para un central sin sede asignada usa la primera sede del catálogo', () => {
    const catalogos = TestBed.inject(ConsultasCatalogosService);
    catalogos.cargar().subscribe();

    const usuario = {
      token: 'jwt',
      userId: 1,
      nombre: 'Central',
      sede: 'Mendoza',
      geograficaId: 1,
      administrador: 0,
    } as LoginResponse;
    usuarioSignal.set(usuario);
    perfil$.next(usuario);

    expect(catalogos.sedeBloqueada()).toBe(false);
    expect(catalogos.sedeUsuario()).toBe(1);
  });
});
