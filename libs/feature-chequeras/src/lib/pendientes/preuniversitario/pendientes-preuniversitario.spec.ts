import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal, WritableSignal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { AuthService, LoginResponse } from '@tesoreria/shared-api';
import { Subject, of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PendientesPreuniversitarioComponent } from './pendientes-preuniversitario';
import { PendientesService } from '../data-access/pendientes.service';

const usuarioBase: LoginResponse = {
  token: 'jwt',
  userId: 20,
  login: 'mgigena',
  nombre: 'Martín Gigena',
  sede: 'Rio Cuarto',
  geograficaId: 5,
  administrador: 0,
};

describe('PendientesPreuniversitarioComponent', () => {
  let fixture: ComponentFixture<PendientesPreuniversitarioComponent>;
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
    preuniversitario: ReturnType<typeof vi.fn>;
  };

  const configurar = async (usuarioInicial: LoginResponse | null) => {
    perfil$ = new Subject<LoginResponse | null>();
    usuarioSignal = signal<LoginResponse | null>(usuarioInicial);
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
      preuniversitario: vi.fn().mockReturnValue(of([])),
    };

    await TestBed.configureTestingModule({
      imports: [PendientesPreuniversitarioComponent],
      providers: [
        provideRouter([]),
        { provide: PendientesService, useValue: servicio },
        { provide: AuthService, useValue: auth },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(PendientesPreuniversitarioComponent);
    fixture.detectChanges();
  };

  it('cuando el perfil se hidrata tarde muestra la sede asignada bloqueada y consulta con esa sede', async () => {
    await configurar({
      token: 'jwt',
      userId: 20,
      login: 'mgigena',
      nombre: 'Martín Gigena',
      sede: 'Sede no encontrada',
    });

    // Mientras el perfil no está hidratado no se consultan catálogos.
    expect(servicio.sedes).not.toHaveBeenCalled();

    usuarioSignal.set(usuarioBase);
    perfil$.next(usuarioBase);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const componente = fixture.componentInstance;
    expect(servicio.sedes).toHaveBeenCalled();
    expect(componente.geograficaId()).toBe(5);
    expect(componente.sedeBloqueada()).toBe(true);

    const sedeSelect = (fixture.nativeElement as HTMLElement).querySelectorAll(
      'select',
    )[2] as HTMLSelectElement;
    expect(sedeSelect.value).toBe('5');
    expect(sedeSelect.disabled).toBe(true);

    componente.buscar();
    expect(servicio.preuniversitario).toHaveBeenCalledWith(10, 37, 5);
  });

  it('un administrador mantiene el selector habilitado y puede cambiar de sede', async () => {
    const admin = { ...usuarioBase, administrador: 1 };
    await configurar(admin);
    perfil$.next(admin);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const componente = fixture.componentInstance;
    expect(componente.sedeBloqueada()).toBe(false);
    const sedeSelect = (fixture.nativeElement as HTMLElement).querySelectorAll(
      'select',
    )[2] as HTMLSelectElement;
    expect(sedeSelect.disabled).toBe(false);

    componente.cambiarSede('1');
    fixture.detectChanges();
    expect(componente.geograficaId()).toBe(1);
  });
});
