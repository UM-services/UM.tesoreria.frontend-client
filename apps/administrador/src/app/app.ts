import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ShellMenuItem, UiShellComponent } from '@tesoreria/ui-layout';

@Component({
  standalone: true,
  imports: [UiShellComponent],
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<ui-shell moduleName="Administrador" [menuItems]="menuItems" />`,
})
export class AppComponent {
  title = 'administrador';

  readonly menuItems: ShellMenuItem[] = [
    { label: 'Personas', path: '/personas' },
    { label: 'Gastos', path: '/gastos' },
    { label: 'Proveedores', path: '/proveedores' },
    { label: 'Dependencias', path: '/dependencias' },
    { label: 'Usuarios', path: '/usuarios' },
    { label: 'Asignaciones de Chequeras', path: '/asignaciones' },
    { label: 'Autorizantes de envío', path: '/autorizantes-envio', permiso: 'compras.autorizantes.configurar' },
    { label: 'Autoridades de presupuesto', path: '/autoridades-presupuesto' },
    { label: 'Presupuestos mínimos', path: '/cotizaciones-minimas', permiso: 'compras.cotizaciones.configurar' },
    { label: 'Permisos', path: '/permisos' },
    { label: 'Solicitudes de acceso', path: '/solicitudes' },
    { label: 'Roles', path: '/roles' },
    { label: 'Catálogo', path: '/catalogo' },
    { label: 'Simulador', path: '/simulador' },
    {
      label: 'Mantenimiento',
      path: '/mantenimiento',
      soloGrupo: true,
      children: [
        {
          label: 'Eliminar OP anuladas',
          path: '/mantenimiento/eliminar-ordenes-pago',
          permiso: 'pagos.orden_pago.eliminar',
        },
      ],
    },
  ];
}
