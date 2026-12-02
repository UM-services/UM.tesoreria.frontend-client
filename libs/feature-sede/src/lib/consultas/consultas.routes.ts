import { Route } from '@angular/router';
import { permisoAlgunoGuard, permisoGuard } from '@tesoreria/shared-api';

/**
 * Rutas de Consultas de la app Sede (ex grupo Consultas de prjSede).
 */
export const consultasRoutes: Route[] = [
  {
    path: '',
    canActivate: [
      permisoAlgunoGuard([
        'chequeras.consultas.emitidas',
        'chequeras.consultas.registroPagos',
        'chequeras.consultas.deudores',
        'chequeras.consultas.morosidad',
        'chequeras.consultas.porCarrera',
        'chequeras.consultas.bajasCarrera',
        'chequeras.consultas.porCurso',
        'chequeras.consultas.deudoresPeriodo',
      ]),
    ],
    loadComponent: () => import('./home/consultas-home').then((m) => m.ConsultasHomeComponent),
  },
  {
    path: 'chequeras-emitidas',
    canActivate: [permisoGuard('chequeras.consultas.emitidas')],
    loadComponent: () =>
      import('@tesoreria/feature-chequeras').then((m) => m.ChequerasEmitidasComponent),
  },
  {
    path: 'registro-pagos',
    canActivate: [permisoGuard('chequeras.consultas.registroPagos')],
    loadComponent: () =>
      import('@tesoreria/feature-chequeras').then((m) => m.RegistroPagosComponent),
  },
  {
    path: 'deudores',
    canActivate: [permisoGuard('chequeras.consultas.deudores')],
    loadComponent: () => import('@tesoreria/feature-chequeras').then((m) => m.DeudoresComponent),
  },
  {
    path: 'morosidad-mensual',
    canActivate: [permisoGuard('chequeras.consultas.morosidad')],
    loadComponent: () =>
      import('@tesoreria/feature-chequeras').then((m) => m.MorosidadMensualComponent),
  },
  {
    path: 'morosidad-global',
    canActivate: [permisoGuard('chequeras.consultas.morosidad')],
    loadComponent: () =>
      import('@tesoreria/feature-chequeras').then((m) => m.MorosidadGlobalComponent),
  },
  {
    path: 'grado-carrera',
    canActivate: [permisoGuard('chequeras.consultas.porCarrera')],
    loadComponent: () =>
      import('@tesoreria/feature-chequeras').then((m) => m.GradoCarreraComponent),
  },
  {
    path: 'bajas-carrera',
    canActivate: [permisoGuard('chequeras.consultas.bajasCarrera')],
    loadComponent: () =>
      import('@tesoreria/feature-chequeras').then((m) => m.BajasCarreraComponent),
  },
  {
    path: 'grado-curso',
    canActivate: [permisoGuard('chequeras.consultas.porCurso')],
    loadComponent: () =>
      import('@tesoreria/feature-chequeras').then((m) => m.GradoCursoComponent),
  },
  {
    path: 'deudores-periodo',
    canActivate: [permisoGuard('chequeras.consultas.deudoresPeriodo')],
    loadComponent: () =>
      import('@tesoreria/feature-chequeras').then((m) => m.DeudoresPeriodoComponent),
  },
  {
    path: 'auditoria',
    canActivate: [permisoGuard('chequeras.auditoria.consultar')],
    loadComponent: () =>
      import('@tesoreria/feature-chequeras').then((m) => m.AuditoriaEnvioComponent),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
