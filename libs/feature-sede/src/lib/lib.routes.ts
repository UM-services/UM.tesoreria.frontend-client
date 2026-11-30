import { Route } from '@angular/router';

/**
 * Rutas del módulo Sede. Hoy sólo el dashboard; las secciones de Chequera viven
 * en `feature-chequeras` y las de Pendientes/Consultas se agregarán acá.
 */
export const sedeRoutes: Route[] = [
  {
    path: '',
    loadComponent: () => import('./home/sede-home').then((m) => m.SedeHomeComponent),
  },
];
