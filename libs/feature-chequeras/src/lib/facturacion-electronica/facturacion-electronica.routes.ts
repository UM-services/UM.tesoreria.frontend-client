import { Route } from '@angular/router';
import { permisoAlgunoGuard, permisoGuard } from '@tesoreria/shared-api';

export const facturacionElectronicaRoutes: Route[] = [
  {
    path: '',
    canActivate: [
      permisoAlgunoGuard([
        'chequeras.facturacionElectronica.consultar',
        'chequeras.facturacionElectronica.recibosEmitidos',
      ]),
    ],
    loadComponent: () =>
      import('./home/facturacion-electronica-home').then(
        (m) => m.FacturacionElectronicaHomeComponent,
      ),
  },
  {
    path: 'gestion',
    canActivate: [permisoGuard('chequeras.facturacionElectronica.consultar')],
    loadComponent: () =>
      import('./gestion/facturacion-electronica').then((m) => m.FacturacionElectronicaComponent),
  },
  {
    path: 'automatica',
    canActivate: [permisoGuard('chequeras.facturacionElectronica.consultar')],
    loadComponent: () =>
      import('./automatica/facturacion-electronica-automatica').then(
        (m) => m.FacturacionElectronicaAutomaticaComponent,
      ),
  },
  {
    path: 'recibos-emitidos',
    canActivate: [permisoGuard('chequeras.facturacionElectronica.recibosEmitidos')],
    loadComponent: () =>
      import('./recibos-emitidos/detalle-recibos-emitidos').then(
        (m) => m.DetalleRecibosEmitidosComponent,
      ),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
