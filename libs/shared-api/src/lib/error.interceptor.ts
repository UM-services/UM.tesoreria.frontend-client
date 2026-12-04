import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AccesoDenegadoService } from './acceso-denegado.service';
import { AuthService } from './auth.service';
import { API_URL } from './tokens';

/** No se reporta como "acceso denegado" lo que forma parte del flujo de sesión. */
const RUTAS_EXCLUIDAS = ['/auth/login', '/permisoEfectivo/'];

function esRutaExcluida(url: string): boolean {
  const limpia = url.split('?')[0].replace(/\/+$/, '');
  return RUTAS_EXCLUIDAS.some(ruta => limpia.includes(ruta));
}

/**
 * Una respuesta sólo puede cerrar la sesión de Tesorería si vino de una API de Tesorería.
 * Un 401/403 de un servicio ajeno (p. ej. Haberes) no dice nada de la sesión local: lo
 * resuelve la pantalla que hizo la llamada.
 */
function esApiDeTesoreria(url: string, apiUrl: string): boolean {
  try {
    const peticion = new URL(url, 'http://tesoreria.local');
    if (peticion.pathname.startsWith('/api/tesoreria/')) {
      return true;
    }
    const api = new URL(apiUrl, 'http://tesoreria.local');
    const base = api.pathname.replace(/\/auth\/?$/, '');
    return base !== '' && peticion.origin === api.origin && peticion.pathname.startsWith(base);
  } catch {
    return false;
  }
}

function mensajeDelCuerpo(error: HttpErrorResponse, fallback: string): string {
  const body: unknown = error.error;
  if (typeof body === 'string' && body.trim()) {
    return body.trim();
  }
  if (body && typeof body === 'object') {
    const { detail, message, error: titulo } = body as {
      detail?: unknown;
      message?: unknown;
      error?: unknown;
    };
    for (const valor of [detail, message, titulo]) {
      if (typeof valor === 'string' && valor.trim()) {
        return valor.trim();
      }
    }
  }
  return fallback;
}

function claveDelMensaje(mensaje: string): string | undefined {
  const coincidencia = /Permiso requerido:\s*([\w.]+)/i.exec(mensaje);
  return coincidencia?.[1];
}

/**
 * 401 → la identidad no es válida (o expiró): se cierra la sesión y se vuelve al
 * login conservando `returnUrl`.
 *
 * 403 → el usuario está autenticado pero no autorizado. NO se toca la sesión ni
 * se navega: se publica el detalle en `AccesoDenegadoService` y la UI muestra un
 * aviso (banner del shell / página `sin-acceso`). Así una denegación normal deja
 * de expulsar al usuario y de obligarlo a loguearse de nuevo.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const accesoDenegado = inject(AccesoDenegadoService);
  const apiUrl = inject(API_URL);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      const enLogin = req.url.split('?')[0].replace(/\/+$/, '').endsWith('/auth/login');
      const deTesoreria = esApiDeTesoreria(req.url, apiUrl);

      if (error.status === 401 && !enLogin && deTesoreria) {
        const returnUrl = router.url;
        authService.logout();
        if (!returnUrl.startsWith('/login')) {
          void router.navigate(['/login'], {
            queryParams: { returnUrl, motivo: 'sesion-expirada' },
            replaceUrl: true,
          });
        }
      }

      if (error.status === 403 && !enLogin && deTesoreria && !esRutaExcluida(req.url)) {
        const mensaje = mensajeDelCuerpo(
          error,
          'No tenés autorización para realizar esta acción.',
        );
        accesoDenegado.reportar({
          tipo: 'permiso',
          mensaje,
          clave: claveDelMensaje(mensaje),
          origen: req.url,
        });
      }

      return throwError(() => error);
    }),
  );
};
