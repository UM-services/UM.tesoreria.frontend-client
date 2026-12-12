import { Route } from '@angular/router';
import { confirmarSalida, permisoAlgunoGuard, permisoGuard } from '@tesoreria/shared-api';

/**
 * Rutas del grupo Chequera para la app Sede (ex menú Chequera de prjSede).
 * Reutiliza las pantallas ya migradas y va sumando las que faltan (estado,
 * por persona, sin persona, reemplazo y eliminación).
 */
export const chequeraRoutes: Route[] = [
  {
    path: '',
    canActivate: [
      permisoAlgunoGuard([
        'chequeras.emision.individual',
        'chequeras.cobranzas.pagoManual',
        'chequeras.cobranzas.baja',
        'chequeras.estado.consultar',
        'chequeras.porPersona.consultar',
        'chequeras.estadoSinPersona.consultar',
        'chequeras.habilitarDeudor',
        'chequeras.eliminar',
        'chequeras.modificar',
        'chequeras.reemplazo.consultar',
        'chequeras.reemplazo.ejecutar',
        'chequeras.reemplazo.deshacer',
      ]),
    ],
    loadComponent: () => import('./home/chequera-home').then((m) => m.ChequeraHomeComponent),
  },
  {
    path: 'emision',
    canActivate: [permisoGuard('chequeras.emision.individual')],
    canDeactivate: [confirmarSalida('Hay cambios sin guardar en el borrador. ¿Salir igual?')],
    loadComponent: () =>
      import('../emision/individual/emision-individual').then((m) => m.EmisionIndividualComponent),
  },
  {
    path: 'pago-manual',
    canActivate: [permisoGuard('chequeras.cobranzas.pagoManual')],
    loadComponent: () =>
      import('../cobranzas/pago-manual/pago-manual').then((m) => m.PagoManualComponent),
  },
  {
    path: 'baja',
    canActivate: [permisoGuard('chequeras.cobranzas.baja')],
    loadComponent: () =>
      import('../cobranzas/baja/baja-chequera').then((m) => m.BajaChequeraComponent),
  },
  {
    // Estado de chequera: se reutiliza la pantalla ya implementada en externo-consulta.
    // Respeta sus restricciones: si el usuario no tiene asignaciones, no puede ver el estado.
    // `data.acciones` habilita el panel de operador de sede (observaciones, suspensión,
    // recalcular pagado); el portal externo monta la misma pantalla sin ese flag.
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
    path: '**',
    redirectTo: '',
  },
];
