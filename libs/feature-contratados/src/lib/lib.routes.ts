import { Route } from '@angular/router';
import { permisoGuard } from '@tesoreria/shared-api';

/**
 * Rutas del módulo Contratados. Cada pantalla nueva declara su permiso
 * (`modulo.accion`) y el menú/landing usan las mismas claves.
 */
export const CONTRATADOS_ROUTES: Route[] = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./landing/contratados-landing').then((m) => m.ContratadosLandingComponent),
  },
  {
    path: 'contratos',
    canActivate: [permisoGuard('contratados.contrato.consultar')],
    loadComponent: () => import('./contratos/contratos').then((m) => m.ContratosComponent),
  },
  {
    path: 'ajustes',
    canActivate: [permisoGuard('contratados.ajuste.ejecutar')],
    loadComponent: () => import('./ajustes/ajustes').then((m) => m.AjustesComponent),
  },
  {
    path: 'planilla',
    canActivate: [permisoGuard('contratados.planilla.descargar')],
    loadComponent: () => import('./planilla/planilla').then((m) => m.PlanillaComponent),
  },
  {
    path: 'facturas/pendientes',
    canActivate: [permisoGuard('contratados.factura.consultar')],
    loadComponent: () => import('./pendientes/pendientes').then((m) => m.PendientesComponent),
  },
  {
    path: 'facturas',
    canActivate: [permisoGuard('contratados.factura.consultar')],
    loadComponent: () => import('./facturas/facturas').then((m) => m.FacturasComponent),
  },
  {
    path: 'excluidos',
    canActivate: [permisoGuard('contratados.excluidos.editar')],
    loadComponent: () => import('./excluidos/excluidos').then((m) => m.ExcluidosComponent),
  },
  {
    path: 'envios/santander',
    canActivate: [permisoGuard('contratados.santander.generar')],
    loadComponent: () => import('./santander/santander').then((m) => m.SantanderComponent),
  },
  {
    path: 'envios',
    canActivate: [permisoGuard('contratados.factura.consultar')],
    loadComponent: () => import('./envios/envios').then((m) => m.EnviosComponent),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
