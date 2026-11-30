import { Route } from '@angular/router';
import { permisoAlgunoGuard, permisoGuard } from '@tesoreria/shared-api';

/**
 * Rutas de Pendientes de la app Sede (ex menú Pendientes de prjSede).
 */
export const pendientesRoutes: Route[] = [
  {
    path: '',
    canActivate: [
      permisoAlgunoGuard(['chequeras.pendientes.grado', 'chequeras.pendientes.preuniversitario']),
    ],
    loadComponent: () => import('./home/pendientes-home').then((m) => m.PendientesHomeComponent),
  },
  {
    path: 'grado',
    canActivate: [permisoGuard('chequeras.pendientes.grado')],
    loadComponent: () => import('./grado/pendientes-grado').then((m) => m.PendientesGradoComponent),
  },
  {
    path: 'preuniversitario',
    canActivate: [permisoGuard('chequeras.pendientes.preuniversitario')],
    loadComponent: () =>
      import('./preuniversitario/pendientes-preuniversitario').then(
        (m) => m.PendientesPreuniversitarioComponent,
      ),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
