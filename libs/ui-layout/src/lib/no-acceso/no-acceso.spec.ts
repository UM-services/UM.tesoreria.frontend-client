import { Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { describe, expect, it } from 'vitest';
import { API_URL, AccesoDenegadoService } from '@tesoreria/shared-api';
import { NoAccesoComponent } from './no-acceso';

@Component({ standalone: true, selector: 'lib-login-stub', template: '' })
class LoginStubComponent {}

describe('NoAccesoComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NoAccesoComponent],
      providers: [
        provideRouter([{ path: 'login', component: LoginStubComponent }]),
        provideHttpClient(),
        { provide: API_URL, useValue: '' },
      ],
    }).compileComponents();
  });

  it('muestra el mensaje de acceso restringido', () => {
    const fixture = TestBed.createComponent(NoAccesoComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Acceso restringido');
    expect(fixture.nativeElement.textContent).toContain('Este módulo no está habilitado');
  });

  it('muestra el permiso que falta y ofrece solicitar acceso', () => {
    TestBed.inject(AccesoDenegadoService).reportar({
      tipo: 'permiso',
      mensaje: 'No tenés permiso para acceder a esta pantalla.',
      clave: 'compras.gastos',
    });
    localStorage.setItem(
      'currentUser',
      JSON.stringify({ token: 'jwt', userId: 9, nombre: 'Sin Permiso', sede: 'Mendoza' }),
    );

    const fixture = TestBed.createComponent(NoAccesoComponent);
    fixture.detectChanges();
    const texto = fixture.nativeElement.textContent as string;

    expect(texto).toContain('No tenés permiso para esta pantalla');
    expect(texto).toContain('compras.gastos');
    expect(texto).toContain('Solicitar acceso');
    expect(texto).toContain('Ir al inicio');
  });

  // protects=con el perfil sin verificar la pantalla no se presenta como falta de permiso: ofrece Reintentar hacia la ruta pedida y no ofrece Solicitar acceso; fails_when=un Central con /me caído ve «no está habilitado» y «Solicitar acceso» sin reintento; no_claim=la guard la cubre module-access.guard.spec
  it('perfil sin verificar: ofrece reintentar y no solicitar acceso', async () => {
    TestBed.inject(AccesoDenegadoService).reportar({
      tipo: 'perfil',
      mensaje: 'No pudimos confirmar con el servidor que tu usuario sea de Central.',
      reintentarUrl: '/login',
    });
    localStorage.setItem(
      'currentUser',
      JSON.stringify({ token: 'jwt', userId: 9, nombre: 'Central', sede: 'Mendoza' }),
    );
    const fixture = TestBed.createComponent(NoAccesoComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const texto = el.textContent as string;
    expect(texto).toContain('Perfil sin verificar');
    expect(texto).toContain('No pudimos verificar tu perfil');
    expect(texto).toContain('No pudimos confirmar con el servidor');
    expect(texto).not.toContain('Solicitar acceso');
    expect(texto).not.toContain('no está habilitado');
    const reintentar = [...el.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Reintentar'),
    ) as HTMLButtonElement;
    expect(reintentar).toBeDefined();
    const router = TestBed.inject(Router);
    reintentar.click();
    await fixture.whenStable();
    expect(router.url).toBe('/login');
  });

  // protects=si el reintento vuelve a fallar (la guard redirige otra vez a sin-acceso) el botón vuelve a habilitarse sin otra interacción; fails_when=queda «Verificando…» deshabilitado en zoneless; no_claim=no prueba la guard real
  it('perfil sin verificar: un reintento fallido vuelve a habilitar Reintentar', async () => {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [NoAccesoComponent],
      providers: [
        provideRouter([
          {
            path: 'protegida',
            canActivate: [() => inject(Router).parseUrl('/sin-acceso')],
            component: LoginStubComponent,
          },
          { path: 'sin-acceso', component: LoginStubComponent },
        ]),
        provideHttpClient(),
        { provide: API_URL, useValue: '' },
      ],
    }).compileComponents();
    TestBed.inject(AccesoDenegadoService).reportar({
      tipo: 'perfil',
      mensaje: 'No pudimos confirmar con el servidor que tu usuario sea de Central.',
      reintentarUrl: '/protegida',
    });
    const fixture = TestBed.createComponent(NoAccesoComponent);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const boton = () =>
      [...el.querySelectorAll('button')].find((b) =>
        /Reintentar|Verificando/.test(b.textContent ?? ''),
      ) as HTMLButtonElement;
    boton().click();
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(TestBed.inject(Router).url).toBe('/sin-acceso');
    expect(boton().textContent).toContain('Reintentar');
    expect(boton().disabled).toBe(false);
  });

  // protects=al recargar /sin-acceso (aviso en memoria perdido) el motivo «perfil» se lee de la URL y se sigue ofreciendo Reintentar hacia la ruta pedida, sin Solicitar acceso; fails_when=tras F5 un Central ve «módulo no habilitado» y «Solicitar acceso»; no_claim=no recarga un navegador real
  it('perfil sin verificar sobrevive a la recarga por la URL', async () => {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'sin-acceso', component: NoAccesoComponent },
          { path: 'ingresos/asignacion-cuentas', component: LoginStubComponent },
        ]),
        provideHttpClient(),
        { provide: API_URL, useValue: '' },
      ],
    }).compileComponents();
    localStorage.setItem(
      'currentUser',
      JSON.stringify({ token: 'jwt', userId: 9, nombre: 'Central', sede: 'Mendoza' }),
    );
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(
      '/sin-acceso?motivo=perfil&volver=%2Fingresos%2Fasignacion-cuentas',
    );
    const texto = harness.routeNativeElement?.textContent ?? '';
    expect(texto).toContain('No pudimos verificar tu perfil');
    expect(texto).not.toContain('Solicitar acceso');
    const reintentar = [...(harness.routeNativeElement?.querySelectorAll('button') ?? [])].find(
      (b) => b.textContent?.includes('Reintentar'),
    ) as HTMLButtonElement;
    reintentar.click();
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/ingresos/asignacion-cuentas');
  });

  // protects=sin motivo en la URL (rechazo de sede) la recarga muestra el módulo no habilitado, y un «volver» externo no se usa; fails_when=un sede ve Reintentar o se navega a una URL de otro origen; no_claim=no prueba la guard
  it('sin motivo en la URL sigue siendo módulo no habilitado y no acepta rutas externas', async () => {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'sin-acceso', component: NoAccesoComponent }]),
        provideHttpClient(),
        { provide: API_URL, useValue: '' },
      ],
    }).compileComponents();
    const harness = await RouterTestingHarness.create();
    const sede = await harness.navigateByUrl('/sin-acceso', NoAccesoComponent);
    expect(sede.esPerfil).toBe(false);
    expect(harness.routeNativeElement?.textContent).toContain(
      'Este módulo no está habilitado para su usuario',
    );
    expect(harness.routeNativeElement?.textContent).not.toContain('Reintentar');

    TestBed.inject(AccesoDenegadoService).limpiar();
    await harness.navigateByUrl('/');
    const externo = await harness.navigateByUrl(
      '/sin-acceso?motivo=perfil&volver=%2F%2Fotro.example',
      NoAccesoComponent,
    );
    expect(externo.detalle?.reintentarUrl).toBe('/');
  });

  // protects=si otra guard vuelve a sin-acceso con otro motivo, el Router reutiliza la pantalla y el mensaje se actualiza; fails_when=queda «No pudimos verificar tu perfil» con Reintentar para un rechazo de módulo; no_claim=no prueba la guard real
  it('reutilizada por el Router muestra el motivo nuevo', async () => {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'sin-acceso', component: NoAccesoComponent }]),
        provideHttpClient(),
        { provide: API_URL, useValue: '' },
      ],
    }).compileComponents();
    const harness = await RouterTestingHarness.create();
    const primera = await harness.navigateByUrl(
      '/sin-acceso?motivo=perfil&volver=%2Fingresos%2Fasignacion-cuentas',
      NoAccesoComponent,
    );
    expect(primera.esPerfil).toBe(true);
    TestBed.inject(AccesoDenegadoService).reportar({
      tipo: 'modulo',
      mensaje: 'Esta pantalla es sólo para usuarios de Central.',
    });
    const segunda = await harness.navigateByUrl('/sin-acceso', NoAccesoComponent);
    expect(segunda).toBe(primera);
    const texto = harness.routeNativeElement?.textContent ?? '';
    expect(texto).toContain('Este módulo no está habilitado para su usuario');
    expect(texto).not.toContain('Reintentar');
  });

  // protects=el usuario de sede conserva el mensaje y Solicitar acceso, sin Reintentar; fails_when=el cambio del perfil sin verificar altera la pantalla de módulo; no_claim=no prueba el modal
  it('módulo no habilitado: sin reintentar y con solicitar acceso', () => {
    TestBed.inject(AccesoDenegadoService).reportar({
      tipo: 'modulo',
      mensaje: 'Esta pantalla es sólo para usuarios de Central.',
    });
    localStorage.setItem(
      'currentUser',
      JSON.stringify({ token: 'jwt', userId: 9, nombre: 'Sede', sede: 'San Rafael' }),
    );
    const fixture = TestBed.createComponent(NoAccesoComponent);
    fixture.detectChanges();
    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('Acceso restringido');
    expect(texto).toContain('Este módulo no está habilitado para su usuario');
    expect(texto).toContain('Esta pantalla es sólo para usuarios de Central.');
    expect(texto).toContain('Solicitar acceso');
    expect(texto).not.toContain('Reintentar');
  });

  it('el botón cierra la sesión guardada', () => {
    localStorage.setItem(
      'currentUser',
      JSON.stringify({ token: 'jwt', userId: 9, nombre: 'Sin Permiso', sede: 'Mendoza' }),
    );
    const fixture = TestBed.createComponent(NoAccesoComponent);
    const button = [...fixture.nativeElement.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Cerrar sesión'),
    ) as HTMLButtonElement;

    button.click();

    expect(localStorage.getItem('currentUser')).toBeNull();
  });
});
