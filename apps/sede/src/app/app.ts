import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ShellMenuItem, UiShellComponent } from '@tesoreria/ui-layout';

@Component({
  standalone: true,
  imports: [UiShellComponent],
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<ui-shell moduleName="Sede" [menuItems]="menuItems" />`,
})
export class AppComponent {
  readonly menuItems: ShellMenuItem[] = [
    { label: 'Dashboard', path: '/' },
    {
      label: 'Chequera',
      path: '/chequera',
      children: [
        {
          label: 'Emisión individual',
          path: '/chequera/emision',
          permiso: 'chequeras.emision.individual',
        },
        {
          label: 'Carga manual de pago',
          path: '/chequera/pago-manual',
          permiso: 'chequeras.cobranzas.pagoManual',
        },
        {
          label: 'Baja de chequera',
          path: '/chequera/baja',
          permiso: 'chequeras.cobranzas.baja',
        },
        {
          label: 'Eliminación de chequera',
          path: '/chequera/eliminacion',
          permiso: 'chequeras.eliminar',
        },
        {
          label: 'Reemplazo de chequera',
          path: '/chequera/reemplazo',
          permiso: 'chequeras.reemplazo.consultar',
        },
        {
          label: 'Estado de chequera',
          path: '/chequera/estado',
          permiso: 'chequeras.estado.consultar',
        },
        {
          label: 'Chequeras por persona',
          path: '/chequera/por-persona',
          permiso: 'chequeras.porPersona.consultar',
        },
        {
          label: 'Estado sin persona',
          path: '/chequera/sin-persona',
          permiso: 'chequeras.estadoSinPersona.consultar',
        },
      ],
    },
    {
      label: 'Facturas',
      path: '/facturas',
      soloGrupo: true,
      children: [
        {
          label: 'Facturas de compras',
          path: '/facturas',
          permiso: 'pagos.factura.consultar',
        },
        {
          label: 'Asignación de costos',
          path: '/costos',
          permiso: 'pagos.costos.asignar',
        },
        {
          label: 'Órdenes de pago',
          path: '/ordenes-pago',
          permiso: 'pagos.orden_pago.consultar',
        },
        {
          label: 'Anulación de comprobantes',
          path: '/anulaciones',
          permiso: 'pagos.orden_pago.anular',
        },
        { label: 'Proveedores', path: '/proveedores' },
      ],
    },
    { label: 'Personas', path: '/personas' },
  ];
}
