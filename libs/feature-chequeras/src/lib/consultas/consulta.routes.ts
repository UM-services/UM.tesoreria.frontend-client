import { Route } from '@angular/router';
import { permisoAlgunoGuard, permisoGuard } from '@tesoreria/shared-api';

/**
 * Rutas de Consultas. Cada pantalla declara su permiso (`chequeras.consultas.*`); la home
 * alcanza con tener al menos uno porque agrupa las tarjetas de la sección.
 */
export const consultaRoutes: Route[] = [
  {
    path: '',
    canActivate: [
      permisoAlgunoGuard([
        'chequeras.consultas.detalleCuotas',
        'chequeras.consultas.registroPagos',
        'chequeras.consultas.deudores',
        'chequeras.consultas.morosidad',
        'chequeras.consultas.porCarrera',
        'chequeras.consultas.bajasCarrera',
        'chequeras.consultas.porCurso',
        'chequeras.consultas.deudoresPeriodo',
        'chequeras.consultas.consolidado',
      ]),
    ],
    loadComponent: () => import('./home/consultas-home').then((m) => m.ConsultasHomeComponent),
  },
  {
    path: 'detalle-cuotas',
    canActivate: [
      permisoAlgunoGuard([
        'chequeras.consultas.detalleCuotas',
        'chequeras.consultas.detalleCuotasBorrador',
      ]),
    ],
    loadComponent: () =>
      import('./detalle-cuotas/detalle-cuotas-facultad-sede').then(
        (m) => m.DetalleCuotasFacultadSedeComponent,
      ),
  },
  {
    path: 'registro-pagos',
    canActivate: [permisoGuard('chequeras.consultas.registroPagos')],
    loadComponent: () =>
      import('./registro-pagos/registro-pagos').then((m) => m.RegistroPagosComponent),
  },
  {
    path: 'deudores',
    canActivate: [permisoGuard('chequeras.consultas.deudores')],
    loadComponent: () => import('./deudores/deudores').then((m) => m.DeudoresComponent),
  },
  {
    path: 'morosidad-mensual',
    canActivate: [permisoGuard('chequeras.consultas.morosidad')],
    loadComponent: () =>
      import('./morosidad-mensual/morosidad-mensual').then((m) => m.MorosidadMensualComponent),
  },
  {
    path: 'morosidad-global',
    canActivate: [permisoGuard('chequeras.consultas.morosidad')],
    loadComponent: () =>
      import('./morosidad-global/morosidad-global').then((m) => m.MorosidadGlobalComponent),
  },
  {
    path: 'grado-carrera',
    canActivate: [permisoGuard('chequeras.consultas.porCarrera')],
    loadComponent: () =>
      import('./grado-carrera/grado-carrera').then((m) => m.GradoCarreraComponent),
  },
  {
    path: 'bajas-carrera',
    canActivate: [permisoGuard('chequeras.consultas.bajasCarrera')],
    loadComponent: () =>
      import('./bajas-carrera/bajas-carrera').then((m) => m.BajasCarreraComponent),
  },
  {
    path: 'grado-curso',
    canActivate: [permisoGuard('chequeras.consultas.porCurso')],
    loadComponent: () => import('./grado-curso/grado-curso').then((m) => m.GradoCursoComponent),
  },
  {
    path: 'deudores-periodo',
    canActivate: [permisoGuard('chequeras.consultas.deudoresPeriodo')],
    loadComponent: () =>
      import('./deudores-periodo/deudores-periodo').then((m) => m.DeudoresPeriodoComponent),
  },
  {
    path: 'consolidado-emision',
    canActivate: [permisoGuard('chequeras.consultas.consolidado')],
    loadComponent: () =>
      import('./consolidado-emision/consolidado-emision').then(
        (m) => m.ConsolidadoEmisionComponent,
      ),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
