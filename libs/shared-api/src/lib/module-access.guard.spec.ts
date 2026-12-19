import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import {
  ActivatedRouteSnapshot,
  CanActivateFn,
  provideRouter,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { Observable } from 'rxjs';
import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { AccesoDenegadoService } from './acceso-denegado.service';
import { AuthService } from './auth.service';
import { LoginResponse } from './auth.models';
import { API_URL } from './tokens';
import {
  administradorGuard,
  usuarioCentralGuard,
  usuarioInternoGuard,
} from './module-access.guard';

type Decision = boolean | UrlTree;

const route = {} as ActivatedRouteSnapshot;

const user = (flags: Partial<LoginResponse>): LoginResponse => ({
  token: 'token',
  userId: 2,
  login: 'dquinteros',
  nombre: 'Daniel Quinteros',
  sede: 'Mendoza',
  ...flags,
});

function runGuard(guard: CanActivateFn, url: string): Decision | Observable<Decision> {
  return TestBed.runInInjectionContext(() => guard(route, { url } as RouterStateSnapshot));
}

/** Decisiones síncronas de las guards (flag conocido o sesión nula). */
function decide(guard: CanActivateFn, url: string): Decision | Observable<Decision> {
  return runGuard(guard, url);
}

/**
 * Suscribe una decisión diferida: la suscripción dispara `GET /me/:userId`,
 * que el test resuelve con HttpTestingController antes de leer `value`.
 */
function decideAsync(guard: CanActivateFn, url: string): { value: Decision | undefined } {
  const result = runGuard(guard, url);
  expect(result).toBeInstanceOf(Observable);
  const holder: { value: Decision | undefined } = { value: undefined };
  (result as Observable<Decision>).subscribe((v) => (holder.value = v));
  return holder;
}

describe('administradorGuard', () => {
  let httpTesting: HttpTestingController;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: '' },
      ],
    }).compileComponents();
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
    localStorage.clear();
  });

  it('permite el acceso con administrador = 1 sin llamar a /me', () => {
    TestBed.inject(AuthService).currentUserSignal.set(user({ administrador: 1 }));

    expect(decide(administradorGuard, '/dependencias')).toBe(true);
  });

  it('bloquea con administrador = 0 sin llamar a /me', () => {
    TestBed.inject(AuthService).currentUserSignal.set(user({ administrador: 0 }));

    const decision = decide(administradorGuard, '/dependencias');
    expect(decision).toBeInstanceOf(UrlTree);
    expect((decision as UrlTree).toString()).toBe('/sin-acceso');
  });

  it('espera a /me cuando la sesión no tiene el flag y permite si devuelve administrador = 1', () => {
    TestBed.inject(AuthService).currentUserSignal.set(user({}));

    const pending = decideAsync(administradorGuard, '/dependencias');
    httpTesting.expectOne('/me/2').flush(user({ administrador: 1 }));

    expect(pending.value).toBe(true);
  });

  it('espera a /me cuando la sesión no tiene el flag y bloquea si devuelve administrador = 0', () => {
    TestBed.inject(AuthService).currentUserSignal.set(user({}));

    const pending = decideAsync(administradorGuard, '/dependencias');
    httpTesting.expectOne('/me/2').flush(user({ administrador: 0 }));

    expect(pending.value).toBeInstanceOf(UrlTree);
    expect((pending.value as UrlTree).toString()).toBe('/sin-acceso');
  });

  it('deniega el módulo privilegiado si /me falla', () => {
    TestBed.inject(AuthService).currentUserSignal.set(user({}));

    const pending = decideAsync(administradorGuard, '/dependencias');
    httpTesting
      .expectOne('/me/2')
      .error(new ProgressEvent('error'), { status: 500, statusText: 'Server Error' });

    expect(pending.value).toBeInstanceOf(UrlTree);
    expect((pending.value as UrlTree).toString()).toBe('/sin-acceso');
  });

  it('redirige a /login con returnUrl cuando no hay sesión', () => {
    const decision = decide(administradorGuard, '/dependencias');
    expect(decision).toBeInstanceOf(UrlTree);
    expect((decision as UrlTree).toString()).toBe('/login?returnUrl=%2Fdependencias');
  });
});

describe('usuarioInternoGuard', () => {
  let httpTesting: HttpTestingController;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: '' },
      ],
    }).compileComponents();
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
    localStorage.clear();
  });

  it('permite el acceso interno con usuarioExterno = 0 sin llamar a /me', () => {
    TestBed.inject(AuthService).currentUserSignal.set(user({ usuarioExterno: 0 }));

    expect(decide(usuarioInternoGuard, '/pendientes')).toBe(true);
  });

  it('bloquea con usuarioExterno = 1 sin llamar a /me', () => {
    TestBed.inject(AuthService).currentUserSignal.set(user({ usuarioExterno: 1 }));

    const decision = decide(usuarioInternoGuard, '/pendientes');
    expect(decision).toBeInstanceOf(UrlTree);
    expect((decision as UrlTree).toString()).toBe('/sin-acceso');
  });

  it('espera a /me cuando falta el flag y bloquea si el perfil es externo', () => {
    TestBed.inject(AuthService).currentUserSignal.set(user({}));

    const pending = decideAsync(usuarioInternoGuard, '/pendientes');
    httpTesting.expectOne('/me/2').flush(user({ usuarioExterno: 1 }));

    expect(pending.value).toBeInstanceOf(UrlTree);
    expect((pending.value as UrlTree).toString()).toBe('/sin-acceso');
  });

  it('espera a /me cuando falta el flag y permite si el perfil es interno', () => {
    TestBed.inject(AuthService).currentUserSignal.set(user({}));

    const pending = decideAsync(usuarioInternoGuard, '/pendientes');
    httpTesting.expectOne('/me/2').flush(user({ usuarioExterno: 0 }));

    expect(pending.value).toBe(true);
  });

  it('mantiene el acceso interno si /me falla (comportamiento histórico)', () => {
    TestBed.inject(AuthService).currentUserSignal.set(user({}));

    const pending = decideAsync(usuarioInternoGuard, '/pendientes');
    httpTesting
      .expectOne('/me/2')
      .error(new ProgressEvent('error'), { status: 500, statusText: 'Server Error' });

    expect(pending.value).toBe(true);
  });

  it('redirige a /login con returnUrl cuando no hay sesión', () => {
    const decision = decide(usuarioInternoGuard, '/pendientes');
    expect(decision).toBeInstanceOf(UrlTree);
    expect((decision as UrlTree).toString()).toBe('/login?returnUrl=%2Fpendientes');
  });
});

describe('usuarioCentralGuard', () => {
  let httpTesting: HttpTestingController;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: '' },
      ],
    }).compileComponents();
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
    localStorage.clear();
  });

  const sinAcceso = (decision: unknown) => {
    expect(decision).toBeInstanceOf(UrlTree);
    expect((decision as UrlTree).toString()).toBe('/sin-acceso');
  };

  // protects=Central entra como en Gestión (geográfica nula, 0 o 1) sin pedir el perfil; fails_when=un central queda afuera o se llama a /me; no_claim=no prueba la pantalla
  it('permite geográfica explícita nula, 0 o 1 sin llamar a /me', () => {
    const auth = TestBed.inject(AuthService);
    for (const geograficaId of [null, 0, 1]) {
      auth.currentUserSignal.set(user({ geograficaId: geograficaId as unknown as number }));
      expect(decide(usuarioCentralGuard, '/ingresos/asignacion-cuentas')).toBe(true);
    }
  });

  const motivo = () => TestBed.inject(AccesoDenegadoService).detalle();
  /** Perfil sin verificar: `sin-acceso` con el motivo y la ruta en la URL (sobrevive a F5). */
  const sinVerificar = (decision: unknown) => {
    expect(decision).toBeInstanceOf(UrlTree);
    expect((decision as UrlTree).toString()).toBe(
      '/sin-acceso?motivo=perfil&volver=%2Fingresos%2Fasignacion-cuentas',
    );
  };

  // protects=un operador de sede no entra aunque sea administrador, como Gestión; fails_when=un administrador de sede accede por URL directa; no_claim=no prueba el menú
  it('bloquea geográfica mayor a 1 aunque sea administrador', () => {
    const auth = TestBed.inject(AuthService);
    auth.currentUserSignal.set(user({ geograficaId: 5, administrador: 0 }));
    sinAcceso(decide(usuarioCentralGuard, '/ingresos/asignacion-cuentas'));
    auth.currentUserSignal.set(user({ geograficaId: 5, administrador: 1 }));
    sinAcceso(decide(usuarioCentralGuard, '/ingresos/asignacion-cuentas'));
    expect(motivo()?.tipo).toBe('modulo');
    expect(motivo()?.mensaje).toBe('Esta pantalla es sólo para usuarios de Central.');
    expect(motivo()?.reintentarUrl).toBeUndefined();
  });

  // protects=un perfil que no se pudo verificar no se presenta como usuario de sede: sin-acceso recibe el motivo «perfil» con la ruta para reintentar; un perfil de sede conserva el motivo de módulo; fails_when=un Central con /me caído ve «sólo para usuarios de Central» y «Solicitar acceso»; no_claim=la pantalla la cubre no-acceso.spec
  it('distingue el perfil sin verificar del usuario de sede', () => {
    const auth = TestBed.inject(AuthService);
    auth.currentUserSignal.set(user({ geograficaId: 1 }));
    auth.perfilSinVerificar.set(2);
    const caido = decideAsync(usuarioCentralGuard, '/ingresos/asignacion-cuentas');
    httpTesting
      .expectOne('/me/2')
      .error(new ProgressEvent('error'), { status: 503, statusText: 'Unavailable' });
    sinVerificar(caido.value);
    expect(motivo()).toMatchObject({
      tipo: 'perfil',
      reintentarUrl: '/ingresos/asignacion-cuentas',
    });

    TestBed.inject(AccesoDenegadoService).limpiar();
    const incompleto = decideAsync(usuarioCentralGuard, '/ingresos/asignacion-cuentas');
    httpTesting.expectOne('/me/2').flush(user({}));
    sinVerificar(incompleto.value);
    expect(motivo()?.tipo).toBe('perfil');

    TestBed.inject(AccesoDenegadoService).limpiar();
    const sede = decideAsync(usuarioCentralGuard, '/ingresos/asignacion-cuentas');
    httpTesting.expectOne('/me/2').flush(user({ geograficaId: 5 }));
    sinAcceso(sede.value);
    expect(motivo()?.tipo).toBe('modulo');
    expect(motivo()?.reintentarUrl).toBeUndefined();
  });

  // protects=una sesión sin el campo se resuelve contra /me y no se toma como central; fails_when=perfil no cargado autoriza; no_claim=no prueba la revalidación del constructor
  it('sin geográfica en la sesión pregunta a /me y permite si el perfil es Central', () => {
    TestBed.inject(AuthService).currentUserSignal.set(user({}));
    const central = decideAsync(usuarioCentralGuard, '/ingresos/asignacion-cuentas');
    httpTesting.expectOne('/me/2').flush({ ...user({}), geograficaId: null });
    expect(central.value).toBe(true);
  });

  it('sin geográfica en la sesión pregunta a /me y bloquea si el perfil es de sede', () => {
    TestBed.inject(AuthService).currentUserSignal.set(user({}));
    const sede = decideAsync(usuarioCentralGuard, '/ingresos/asignacion-cuentas');
    httpTesting.expectOne('/me/2').flush(user({ geograficaId: 3 }));
    sinAcceso(sede.value);
  });

  // protects=fail closed: perfil que no responde o que tampoco trae la geográfica no autoriza; fails_when=un error de /me deja pasar; no_claim=no distingue 401 de 500
  it('deniega si /me falla o tampoco trae la geográfica', () => {
    const auth = TestBed.inject(AuthService);
    auth.currentUserSignal.set(user({}));
    const fallo = decideAsync(usuarioCentralGuard, '/ingresos/asignacion-cuentas');
    httpTesting
      .expectOne('/me/2')
      .error(new ProgressEvent('error'), { status: 500, statusText: 'Server Error' });
    sinVerificar(fallo.value);

    auth.currentUserSignal.set(user({}));
    const sinDato = decideAsync(usuarioCentralGuard, '/ingresos/asignacion-cuentas');
    httpTesting.expectOne('/me/2').flush(user({}));
    sinVerificar(sinDato.value);
  });

  // protects=con una revalidación de /me en curso decide con el perfil nuevo, no con el guardado; fails_when=una sesión guardada como Central entra aunque el perfil actual sea de sede; no_claim=no prueba el interceptor
  it('espera la revalidación en curso y decide con el perfil actualizado', () => {
    localStorage.setItem('currentUser', JSON.stringify(user({ geograficaId: 1 })));
    TestBed.inject(AuthService);
    const pending = decideAsync(usuarioCentralGuard, '/ingresos/asignacion-cuentas');
    expect(pending.value).toBeUndefined();
    httpTesting.expectOne('/me/2').flush(user({ geograficaId: 5 }));
    sinAcceso(pending.value);
  });

  // protects=si la revalidación en curso falla no se decide con la sesión guardada; fails_when=un 500 de /me deja entrar con geográfica 1 guardada; no_claim=no prueba el interceptor
  it('deniega si la revalidación en curso falla', () => {
    localStorage.setItem('currentUser', JSON.stringify(user({ geograficaId: 1 })));
    TestBed.inject(AuthService);
    const pending = decideAsync(usuarioCentralGuard, '/ingresos/asignacion-cuentas');
    httpTesting
      .expectOne('/me/2')
      .error(new ProgressEvent('error'), { status: 503, statusText: 'Unavailable' });
    sinVerificar(pending.value);
  });

  // protects=después de una revalidación fallida la geográfica guardada no vuelve a autorizar: la segunda navegación pide /me otra vez y sólo entra si lo confirma; fails_when=el segundo intento entra con la sesión guardada sin consultar; no_claim=no prueba el menú
  it('tras una revalidación fallida vuelve a pedir /me en la siguiente navegación', () => {
    localStorage.setItem('currentUser', JSON.stringify(user({ geograficaId: 1 })));
    const auth = TestBed.inject(AuthService);
    const primera = decideAsync(usuarioCentralGuard, '/ingresos/asignacion-cuentas');
    httpTesting
      .expectOne('/me/2')
      .error(new ProgressEvent('error'), { status: 503, statusText: 'Unavailable' });
    sinVerificar(primera.value);
    expect(auth.perfilSinVerificar()).toBe(2);

    const segunda = decideAsync(usuarioCentralGuard, '/ingresos/asignacion-cuentas');
    expect(segunda.value).toBeUndefined();
    httpTesting
      .expectOne('/me/2')
      .error(new ProgressEvent('error'), { status: 503, statusText: 'Unavailable' });
    sinVerificar(segunda.value);

    const tercera = decideAsync(usuarioCentralGuard, '/ingresos/asignacion-cuentas');
    httpTesting.expectOne('/me/2').flush(user({ geograficaId: 1 }));
    expect(tercera.value).toBe(true);
    expect(auth.perfilSinVerificar()).toBeNull();
    expect(decide(usuarioCentralGuard, '/ingresos/asignacion-cuentas')).toBe(true);
  });

  // protects=un /me sin la geográfica no deja la sesión guardada como prueba de Central; fails_when=el merge conserva la geográfica vieja y el segundo intento entra; no_claim=no prueba otros flags del perfil
  it('tras un /me sin geográfica la siguiente navegación vuelve a consultar', () => {
    localStorage.setItem('currentUser', JSON.stringify(user({ geograficaId: 1 })));
    const auth = TestBed.inject(AuthService);
    const primera = decideAsync(usuarioCentralGuard, '/ingresos/asignacion-cuentas');
    httpTesting.expectOne('/me/2').flush(user({}));
    sinVerificar(primera.value);
    expect(auth.currentUserSignal()?.geograficaId).toBe(1);
    const segunda = decideAsync(usuarioCentralGuard, '/ingresos/asignacion-cuentas');
    httpTesting.expectOne('/me/2').flush(user({ geograficaId: 5 }));
    sinAcceso(segunda.value);
  });

  // protects=si la sesión se cierra mientras se revalida (401) no se autoriza con el usuario anterior; fails_when=se monta la pantalla para un usuario deslogueado; no_claim=un /me exitoso posterior a un logout rehidrata la sesión en AuthService (comportamiento previo, fuera de este cambio)
  it('deniega si la sesión se cerró durante la revalidación', () => {
    localStorage.setItem('currentUser', JSON.stringify(user({ geograficaId: 1 })));
    const auth = TestBed.inject(AuthService);
    const pending = decideAsync(usuarioCentralGuard, '/ingresos/asignacion-cuentas');
    auth.logout();
    httpTesting
      .expectOne('/me/2')
      .flush({ status: 401 }, { status: 401, statusText: 'Unauthorized' });
    expect(pending.value).not.toBe(true);
    expect(auth.currentUserSignal()).toBeNull();
  });

  it('redirige a /login con returnUrl cuando no hay sesión', () => {
    const decision = decide(usuarioCentralGuard, '/ingresos/asignacion-cuentas');
    expect((decision as UrlTree).toString()).toBe(
      '/login?returnUrl=%2Fingresos%2Fasignacion-cuentas',
    );
  });
});
