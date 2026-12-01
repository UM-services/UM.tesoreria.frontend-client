import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ShellMenuItem, UiShellComponent } from '@tesoreria/ui-layout';

@Component({
  standalone: true,
  imports: [UiShellComponent],
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<ui-shell moduleName="Contratados" [menuItems]="menuItems" />`,
})
export class AppComponent {
  title = 'contratados';

  readonly menuItems: ShellMenuItem[] = [
    { label: 'Inicio', path: '/' },
    { label: 'Contratos', path: '/contratos', permiso: 'contratados.contrato.consultar' },
    { label: 'Ajustes', path: '/ajustes', permiso: 'contratados.ajuste.ejecutar' },
    { label: 'Planilla', path: '/planilla', permiso: 'contratados.planilla.descargar' },
    {
      label: 'Facturación',
      path: '/facturas',
      soloGrupo: true,
      children: [
        {
          label: 'Carga de facturas',
          path: '/facturas',
          permiso: 'contratados.factura.consultar',
        },
        {
          label: 'Pendientes',
          path: '/facturas/pendientes',
          permiso: 'contratados.factura.consultar',
        },
        {
          label: 'Excluidos',
          path: '/excluidos',
          permiso: 'contratados.excluidos.editar',
        },
      ],
    },
    {
      label: 'Envíos',
      path: '/envios',
      soloGrupo: true,
      children: [
        {
          label: 'Generación Santander',
          path: '/envios/santander',
          permiso: 'contratados.santander.generar',
        },
        {
          label: 'Contratos enviados',
          path: '/envios',
          permiso: 'contratados.factura.consultar',
        },
      ],
    },
    { label: 'Personas', path: '/personas' },
  ];
}
