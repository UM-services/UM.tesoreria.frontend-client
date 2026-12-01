import { Route } from '@angular/router';
import {
  administradorGuard,
  authGuard,
  permisoGuard,
  SIN_ACCESO_RUTA,
  usuarioInternoGuard,
} from '@tesoreria/shared-api';
import { NoAccesoComponent } from '@tesoreria/ui-layout';

export const appRoutes: Route[] = [
  {
    path: 'login',
    loadComponent: () => import('@tesoreria/ui-auth').then((m) => m.LoginComponent),
  },
  {
    // Ruta pública de las guards de acceso; debe ir antes del wildcard.
    path: SIN_ACCESO_RUTA,
    component: NoAccesoComponent,
  },
  {
    path: '',
    loadChildren: () => import('@tesoreria/feature-sede').then((m) => m.sedeRoutes),
    canActivate: [authGuard, usuarioInternoGuard],
    data: { eyebrow: 'Sede / Dashboard' },
  },
  {
    path: 'chequera',
    loadChildren: () => import('@tesoreria/feature-chequeras').then((m) => m.chequeraRoutes),
    canActivate: [authGuard, usuarioInternoGuard],
    data: { eyebrow: 'Sede / Chequera' },
  },
  {
    path: 'facturas',
    loadChildren: () => import('@tesoreria/feature-pagos').then((m) => m.FACTURAS_ROUTES),
    canActivate: [authGuard, usuarioInternoGuard, permisoGuard('pagos.factura.consultar')],
    data: { eyebrow: 'Sede / Facturas' },
  },
  {
    path: 'costos',
    loadChildren: () => import('@tesoreria/feature-pagos').then((m) => m.COSTOS_ROUTES),
    canActivate: [authGuard, usuarioInternoGuard, permisoGuard('pagos.costos.asignar')],
    data: { eyebrow: 'Sede / Asignación de costos' },
  },
  {
    path: 'ordenes-pago',
    loadChildren: () => import('@tesoreria/feature-pagos').then((m) => m.ORDENES_PAGO_ROUTES),
    canActivate: [authGuard, usuarioInternoGuard, permisoGuard('pagos.orden_pago.consultar')],
    data: { eyebrow: 'Sede / Órdenes de pago' },
  },
  {
    path: 'anulaciones',
    loadChildren: () => import('@tesoreria/feature-pagos').then((m) => m.ANULACIONES_ROUTES),
    canActivate: [authGuard, usuarioInternoGuard, permisoGuard('pagos.orden_pago.anular')],
    data: { eyebrow: 'Sede / Anulación de comprobantes' },
  },
  {
    path: 'mayor',
    loadChildren: () => import('@tesoreria/feature-contable').then((m) => m.MAYOR_ROUTES),
    canActivate: [authGuard, usuarioInternoGuard, permisoGuard('contable.mayor.consultar')],
    data: { eyebrow: 'Sede / Libro Mayor' },
  },
  {
    path: 'personas',
    loadComponent: () => import('@tesoreria/feature-personas').then((m) => m.PersonasComponent),
    canActivate: [authGuard, usuarioInternoGuard],
    data: { eyebrow: 'Sede / Personas' },
  },
  {
    // Alta y configuración de usuarios: sólo administradores (Q4).
    path: 'usuarios',
    loadComponent: () =>
      import('@tesoreria/feature-administrador').then((m) => m.UsuariosComponent),
    canActivate: [authGuard, usuarioInternoGuard, administradorGuard],
    data: { eyebrow: 'Sede / Usuarios' },
  },
  {
    path: 'proveedores',
    loadComponent: () =>
      import('@tesoreria/feature-proveedores').then((m) => m.ProveedoresComponent),
    canActivate: [authGuard, usuarioInternoGuard],
    data: { eyebrow: 'Sede / Proveedores' },
  },
  {
    path: '**',
    redirectTo: '',
  },
];
