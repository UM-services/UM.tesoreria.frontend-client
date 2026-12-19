import { Component, ChangeDetectionStrategy, computed, inject } from '@angular/core';
import { AuthService, esUsuarioCentral } from '@tesoreria/shared-api';
import { ShellMenuItem, UiShellComponent } from '@tesoreria/ui-layout';

/** Menú de Ingresos: sólo para usuarios de Central, como Gestión de escritorio. */
const INGRESOS: ShellMenuItem = {
  label: 'Ingresos',
  path: '/ingresos',
  soloGrupo: true,
  children: [{ label: 'Asignación de cuentas', path: '/ingresos/asignacion-cuentas' }],
};

@Component({
  standalone: true,
  imports: [UiShellComponent],
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<ui-shell moduleName="Contable" [menuItems]="menuItems()" />`,
})
export class AppComponent {
  private readonly auth = inject(AuthService);

  title = 'contable';

  private readonly menuBase: ShellMenuItem[] = [
    { label: 'Inicio', path: '/' },
    { label: 'Plan de cuentas', path: '/plan-cuentas' },
    { label: 'Ejercicios', path: '/ejercicios' },
    { label: 'Cuentas bancarias', path: '/cuentas-bancarias' },
    {
      label: 'Asientos',
      path: '/asientos',
      soloGrupo: true,
      children: [
        {
          label: 'Ingreso',
          path: '/asientos/ingreso',
          permiso: 'contable.asiento_ingreso.consultar',
        },
        {
          label: 'Manual',
          path: '/asientos/manual',
          permiso: 'contable.asiento_manual.consultar',
        },
        {
          label: 'Apertura',
          path: '/asientos/apertura',
          permiso: 'contable.asiento_apertura.calcular',
        },
        {
          label: 'Cierre resultado',
          path: '/asientos/cierre/resultado',
          permiso: 'contable.asiento_cierre.calcular',
        },
        {
          label: 'Cierre activo-pasivo',
          path: '/asientos/cierre/activo-pasivo',
          permiso: 'contable.asiento_cierre.calcular',
        },
      ],
    },
    { label: 'Coeficiente inflación', path: '/asientos/inflacion/coeficientes' },
    {
      label: 'Consultas',
      path: '/consultas',
      soloGrupo: true,
      children: [
        { label: 'Mayor', path: '/consultas/mayor' },
        { label: 'Sumas y saldos', path: '/consultas/sumas-saldos' },
        { label: 'Libro Diario', path: '/consultas/libro-diario' },
        { label: 'Movimientos', path: '/consultas/movimientos' },
        { label: 'Diferencia', path: '/consultas/diferencia' },
        { label: 'Asiento', path: '/consultas/asiento' },
      ],
    },
  ];

  readonly menuItems = computed<ShellMenuItem[]>(() => {
    if (!esUsuarioCentral(this.auth.currentUserSignal())) return this.menuBase;
    const consultas = this.menuBase.findIndex((item) => item.path === '/consultas');
    return [...this.menuBase.slice(0, consultas), INGRESOS, ...this.menuBase.slice(consultas)];
  });
}
