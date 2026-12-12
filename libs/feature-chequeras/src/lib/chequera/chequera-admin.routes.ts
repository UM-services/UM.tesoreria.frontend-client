import { Route } from '@angular/router';
import { permisoAlgunoGuard, permisoGuard } from '@tesoreria/shared-api';

/**
 * Rutas del grupo Chequera de la app Chequeras (ex m_Chequera de prjChequera).
 * No duplica Emisión ni Cobranzas: sólo las operaciones que el legacy ubicaba
 * en Chequera y que la app Sede ya reutiliza.
 */
export const chequeraAdminRoutes: Route[] = [
  {
    path: '',
    canActivate: [
      permisoAlgunoGuard([
        'chequeras.eliminar',
        'chequeras.modificar',
        'chequeras.reemplazo.consultar',
        'chequeras.reemplazo.ejecutar',
        'chequeras.reemplazo.deshacer',
        'chequeras.consultas.emitidas',
        'chequeras.estado.consultar',
        'chequeras.porPersona.consultar',
        'chequeras.estadoSinPersona.consultar',
        'chequeras.habilitarDeudor',
      ]),
    ],
    loadComponent: () =>
      import('./admin-home/chequera-admin-home').then((m) => m.ChequeraAdminHomeComponent),
  },
  {
    path: 'eliminacion',
    canActivate: [permisoAlgunoGuard(['chequeras.eliminar', 'chequeras.modificar'])],
    loadComponent: () =>
      import('./eliminacion/eliminacion-chequera').then((m) => m.EliminacionChequeraComponent),
  },
  {
    path: 'reemplazo',
    canActivate: [
      permisoAlgunoGuard([
        'chequeras.reemplazo.consultar',
        'chequeras.reemplazo.ejecutar',
        'chequeras.reemplazo.deshacer',
      ]),
    ],
    loadComponent: () =>
      import('./reemplazo/reemplazo-chequera').then((m) => m.ReemplazoChequeraComponent),
  },
  {
    path: 'emitidas',
    canActivate: [permisoGuard('chequeras.consultas.emitidas')],
    data: { volverA: '/chequera', volverLabel: 'Volver a Chequera' },
    loadComponent: () =>
      import('../consultas/chequeras-emitidas/chequeras-emitidas').then(
        (m) => m.ChequerasEmitidasComponent,
      ),
  },
  {
    // Estado de chequera: se reutiliza la pantalla ya implementada en externo-consulta.
    // Respeta sus restricciones: si el usuario no tiene asignaciones, no puede ver el estado.
    // `data.acciones` habilita el panel de operador (observaciones, suspensión, recalcular pagado).
    path: 'estado',
    data: { acciones: true },
    canActivate: [permisoGuard('chequeras.estado.consultar')],
    loadComponent: () =>
      import('@tesoreria/feature-externo-consulta').then((m) => m.ChequerasComponent),
  },
  {
    path: 'por-persona',
    canActivate: [permisoGuard('chequeras.porPersona.consultar')],
    loadComponent: () =>
      import('./por-persona/por-persona').then((m) => m.ChequerasPorPersonaComponent),
  },
  {
    path: 'habilitacion',
    canActivate: [permisoGuard('chequeras.habilitarDeudor')],
    loadComponent: () =>
      import('./habilitacion/habilitacion-deudor').then((m) => m.HabilitacionDeudorComponent),
  },
  {
    path: 'sin-persona',
    canActivate: [permisoGuard('chequeras.estadoSinPersona.consultar')],
    loadComponent: () =>
      import('./sin-persona/sin-persona').then((m) => m.EstadoSinPersonaComponent),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
