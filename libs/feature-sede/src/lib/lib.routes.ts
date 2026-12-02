import { Route } from '@angular/router';
import { permisoAlgunoGuard } from '@tesoreria/shared-api';

/**
 * Rutas del módulo Sede. El dashboard vive acá; Chequera, Pendientes y las
 * pantallas de Consultas se montan desde `feature-chequeras`.
 */
export const sedeRoutes: Route[] = [
  {
    path: '',
    loadComponent: () => import('./home/sede-home').then((m) => m.SedeHomeComponent),
  },
  {
    path: 'pendientes',
    canActivate: [
      permisoAlgunoGuard(['chequeras.pendientes.grado', 'chequeras.pendientes.preuniversitario']),
    ],
    loadChildren: () => import('@tesoreria/feature-chequeras').then((m) => m.pendientesRoutes),
  },
  {
    path: 'consultas',
    canActivate: [
      permisoAlgunoGuard([
        'chequeras.consultas.emitidas',
        'chequeras.consultas.registroPagos',
        'chequeras.consultas.deudores',
        'chequeras.auditoria.consultar',
      ]),
    ],
    loadChildren: () => import('./consultas/consultas.routes').then((m) => m.consultasRoutes),
  },
];
