import { Injectable, signal } from '@angular/core';

/**
 * `permiso` y `modulo`: el usuario no tiene habilitada la pantalla. `perfil`: no se pudo verificar
 * el perfil contra el servidor, así que no se sabe si la tiene; se ofrece reintentar.
 */
export type AccesoDenegadoTipo = 'permiso' | 'modulo' | 'perfil';

export interface AccesoDenegadoDetalle {
  tipo: AccesoDenegadoTipo;
  /** Mensaje listo para mostrar al usuario. */
  mensaje: string;
  /** Clave `modulo.accion` que faltó, cuando se conoce. */
  clave?: string;
  /** Módulo/pantalla afectada, cuando se conoce. */
  modulo?: string;
  /** Endpoint que devolvió el 403, sólo para diagnóstico. */
  origen?: string;
  /** Ruta a la que vuelve «Reintentar» cuando el perfil no se pudo verificar. */
  reintentarUrl?: string;
  timestamp: number;
}

type Reporte = Omit<AccesoDenegadoDetalle, 'timestamp'> & { timestamp?: number };

/**
 * Estado global del último acceso denegado (403 / guard de permisos).
 *
 * La UI lo consume para mostrar un aviso NO destructivo: nunca cierra la sesión
 * ni expulsa al login. El login queda reservado para un 401 real (identidad
 * ausente o vencida).
 */
@Injectable({ providedIn: 'root' })
export class AccesoDenegadoService {
  private readonly estado = signal<AccesoDenegadoDetalle | null>(null);
  readonly detalle = this.estado.asReadonly();

  reportar(reporte: Reporte): void {
    const timestamp = reporte.timestamp ?? Date.now();
    const actual = this.estado();

    // Varias llamadas de una misma pantalla pueden devolver el mismo 403:
    // se muestra una sola vez para no llenar la UI de avisos repetidos.
    if (
      actual &&
      actual.tipo === reporte.tipo &&
      actual.clave === reporte.clave &&
      actual.mensaje === reporte.mensaje &&
      timestamp - actual.timestamp < 5000
    ) {
      return;
    }

    this.estado.set({ ...reporte, timestamp });
  }

  limpiar(): void {
    this.estado.set(null);
  }
}
