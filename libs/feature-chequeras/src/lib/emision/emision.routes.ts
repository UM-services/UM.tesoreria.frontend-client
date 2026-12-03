import { Route } from '@angular/router';
import { confirmarSalida, permisoAlgunoGuard, permisoGuard } from '@tesoreria/shared-api';

/**
 * Emisión individual de chequeras (ex frmImpChequera).
 *
 * La landing acepta cualquiera de los permisos de sus pantallas: derivar el guard
 * sólo de `emision.individual` dejaba afuera a los operadores de generación,
 * envío, auditoría o procesos.
 */
export const emisionRoutes: Route[] = [
  {
    path: '',
    canActivate: [
      permisoAlgunoGuard([
        'chequeras.emision.individual',
        'chequeras.generacion.borradores',
        'chequeras.incompletas.consultar',
        'chequeras.envio.consultar',
        'chequeras.auditoria.consultar',
        'chequeras.proceso.consultar',
      ]),
    ],
    loadComponent: () => import('./home/emision-home').then((m) => m.EmisionHomeComponent),
  },
  {
    path: 'individual',
    canActivate: [permisoGuard('chequeras.emision.individual')],
    canDeactivate: [confirmarSalida('Hay cambios sin guardar en el borrador. ¿Salir igual?')],
    loadComponent: () =>
      import('./individual/emision-individual').then((m) => m.EmisionIndividualComponent),
  },
  {
    path: 'individual/:borradorId',
    canActivate: [permisoGuard('chequeras.emision.individual')],
    canDeactivate: [confirmarSalida('Hay cambios sin guardar en el borrador. ¿Salir igual?')],
    loadComponent: () =>
      import('./individual/emision-individual').then((m) => m.EmisionIndividualComponent),
  },
  {
    path: 'borradores',
    canActivate: [permisoGuard('chequeras.emision.individual')],
    loadComponent: () =>
      import('./borradores/borradores-pendientes').then((m) => m.BorradoresPendientesComponent),
  },
  {
    path: 'generacion',
    canActivate: [permisoGuard('chequeras.generacion.borradores')],
    loadComponent: () =>
      import('./generacion/generacion').then((m) => m.GeneracionBorradoresComponent),
  },
  {
    path: 'incompletas',
    canActivate: [permisoGuard('chequeras.incompletas.consultar')],
    loadComponent: () => import('./incompletas/incompletas').then((m) => m.IncompletasComponent),
  },
  {
    path: 'envio',
    canActivate: [permisoGuard('chequeras.envio.consultar')],
    loadComponent: () => import('./envio/envio').then((m) => m.EnvioChequerasComponent),
  },
  {
    path: 'bandeja',
    canActivate: [permisoGuard('chequeras.envio.consultar')],
    loadComponent: () => import('./bandeja/bandeja').then((m) => m.BandejaEnvioComponent),
  },
  {
    path: 'auditoria',
    canActivate: [permisoGuard('chequeras.auditoria.consultar')],
    loadComponent: () => import('./auditoria/auditoria').then((m) => m.AuditoriaEnvioComponent),
  },
  {
    path: 'procesos',
    canActivate: [permisoGuard('chequeras.proceso.consultar')],
    loadComponent: () => import('./procesos/procesos').then((m) => m.ProcesosComponent),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
