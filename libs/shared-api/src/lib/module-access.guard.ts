import { inject } from '@angular/core';
import { CanActivateFn, Router, UrlTree } from '@angular/router';
import { Observable, catchError, map, of } from 'rxjs';
import { AccesoDenegadoService } from './acceso-denegado.service';
import { AuthService } from './auth.service';
import { LoginResponse } from './auth.models';
import { esAdministrador, esUsuarioExterno } from './auth.flags';
import { alcanceGeografico } from './sede-usuario';

/**
 * Ruta pública que cada app debe registrar (con `NoAccesoComponent` de
 * `@tesoreria/ui-layout`) antes del wildcard `**`. Se redirige aquí y no a
 * `/login` porque `LoginComponent` re-navega al existir sesión y se generaría
 * un bucle `/login -> ruta protegida -> /login`.
 */
export const SIN_ACCESO_RUTA = 'sin-acceso';

function denegar(
  router: Router,
  accesoDenegado: AccesoDenegadoService,
  mensaje: string,
): UrlTree {
  accesoDenegado.reportar({ tipo: 'modulo', mensaje });
  return router.parseUrl(`/${SIN_ACCESO_RUTA}`);
}

/**
 * Restringe el módulo a usuarios con `administrador = 1`.
 *
 * Si la sesión guardada aún no trae el flag (sesión creada antes del deploy
 * del backend, o `/login` que devuelve sólo el token), la guardia espera a
 * `GET /me/:userId` antes de decidir: el localStorage es asincrónico y la
 * primera navegación ocurriría antes de la revalidación del constructor.
 * Ante imposibilidad de contactar al perfil, deniega (módulo privilegiado).
 */
export const administradorGuard: CanActivateFn = (_route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const accesoDenegado = inject(AccesoDenegadoService);

  const user = authService.currentUserSignal();
  if (!user) {
    return router.parseUrl(`/login?returnUrl=${state.url}`);
  }

  const mensaje = 'Este módulo requiere permisos de administrador.';
  if (user.administrador != null) {
    return esAdministrador(user) ? true : denegar(router, accesoDenegado, mensaje);
  }

  return authService.getUser(user.userId).pipe(
    map((perfil) =>
      esAdministrador(perfil) ? true : denegar(router, accesoDenegado, mensaje),
    ),
    catchError(() => of(denegar(router, accesoDenegado, mensaje))),
  );
};

/**
 * Bloquea en los módulos internos a usuarios con `usuarioExterno = 1`, que
 * sólo deben poder operar en externo-consulta. Sesiones sin el flag (previas
 * al deploy del backend) se resuelven contra `GET /me/:userId`; si el perfil
 * no responde se mantiene el comportamiento histórico (acceso interno).
 */
export const usuarioInternoGuard: CanActivateFn = (_route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const accesoDenegado = inject(AccesoDenegadoService);

  const user = authService.currentUserSignal();
  if (!user) {
    return router.parseUrl(`/login?returnUrl=${state.url}`);
  }

  const mensaje = 'Este módulo no está disponible para usuarios externos.';
  if (user.usuarioExterno != null) {
    return esUsuarioExterno(user) ? denegar(router, accesoDenegado, mensaje) : true;
  }

  return authService.getUser(user.userId).pipe(
    map((perfil) =>
      esUsuarioExterno(perfil) ? denegar(router, accesoDenegado, mensaje) : true,
    ),
    catchError((): Observable<boolean | UrlTree> => of(true)),
  );
};

/**
 * Pantallas que en el escritorio sólo existían en Gestión, que abre únicamente para usuarios de
 * Central (geográfica nula, 0 o 1). Un operador de sede va a `sin-acceso` aunque sea
 * administrador. Si hay un `GET /me/:userId` en curso decide con su respuesta; si la sesión no trae
 * la geográfica o la última revalidación no la confirmó, la vuelve a pedir. Si el perfil no responde, sigue sin dato o la sesión se cerró mientras
 * tanto, deniega: el perfil no cargado no autoriza.
 */
export const usuarioCentralGuard: CanActivateFn = (_route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const accesoDenegado = inject(AccesoDenegadoService);
  const user = authService.currentUserSignal();
  if (!user) {
    return router.parseUrl(`/login?returnUrl=${state.url}`);
  }
  const mensaje = 'Esta pantalla es sólo para usuarios de Central.';
  const decidir = (perfil: Parameters<typeof alcanceGeografico>[0]): boolean | UrlTree =>
    authService.currentUserSignal()?.userId === user.userId &&
    alcanceGeografico(perfil) === 'central'
      ? true
      : denegar(router, accesoDenegado, mensaje);
  const revalidar = (perfil$: Observable<LoginResponse>) =>
    perfil$.pipe(
      map(decidir),
      catchError(() => of(denegar(router, accesoDenegado, mensaje))),
    );
  const pendiente = authService.revalidacionPendiente(user.userId);
  if (pendiente) {
    return revalidar(pendiente);
  }
  if (
    alcanceGeografico(user) !== 'desconocido' &&
    authService.perfilSinVerificar() !== user.userId
  ) {
    return decidir(user);
  }
  return revalidar(authService.getUser(user.userId));
};
