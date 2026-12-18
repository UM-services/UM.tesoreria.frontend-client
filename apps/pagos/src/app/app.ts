import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ShellMenuItem, UiShellComponent } from '@tesoreria/ui-layout';

@Component({
  standalone: true,
  imports: [UiShellComponent],
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<ui-shell moduleName="Pagos" [menuItems]="menuItems" />`,
})
export class AppComponent {
  title = 'pagos';

  readonly menuItems: ShellMenuItem[] = [
    { label: 'Gastos', path: '/gastos' },
    { label: 'Proveedores', path: '/proveedores' },
    { label: 'Comprobantes', path: '/comprobantes', permiso: 'pagos.comprobantes.consultar' },
    {
      label: 'Compras',
      path: '/facturas',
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
          label: 'Órdenes de pago directas',
          path: '/ordenes-pago-directas',
          permiso: 'pagos.orden_pago.crear',
        },
        {
          label: 'Valores de OP',
          path: '/valores',
          permiso: 'pagos.valores.editar',
        },
      ],
    },
    {
      label: 'Consultas',
      path: '/consultas/ordenes-pago',
      children: [
        {
          label: 'Órdenes de pago',
          path: '/consultas/ordenes-pago',
          permiso: 'pagos.orden_pago.consultar',
        },
      ],
    },
    { label: 'Anulación de OP', path: '/anulaciones', permiso: 'pagos.orden_pago.anular' },
    { label: 'Traza Contable', path: '/traza-contable', permiso: 'pagos.traza.consultar' },
    { label: 'Facturas Pendientes', path: '/pendientes' },
  ];
}
