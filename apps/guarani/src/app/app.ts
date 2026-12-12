import { Component, computed, inject, ChangeDetectionStrategy } from '@angular/core';
import { ShellMenuItem, UiShellComponent } from '@tesoreria/ui-layout';
import { AuthService } from '@tesoreria/shared-api';

@Component({
  standalone: true,
  imports: [UiShellComponent],
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<ui-shell moduleName="Guaraní" [menuItems]="menuItems()" />`,
})
export class AppComponent {
  title = 'guarani';
  private readonly authService = inject(AuthService);

  private readonly allMenuItems: ShellMenuItem[] = [
    { label: 'Pendientes Pre Guaraní', path: '/pendientes-pre-guarani', permiso: 'guarani.pendientes.consultar' },
    {
      label: 'Sedes Guaraní y Sedes Tesium',
      path: '/guarani-ubicaciones',
      permiso: 'guarani.ubicaciones.administrar',
    },
    {
      label: 'Beneficios de requisitos',
      path: '/guarani-beneficios',
      permiso: 'guarani.beneficios.consultar',
    },
    { label: 'Matriculados', path: '/matriculados', permiso: 'guarani.matriculados.consultar' },
    {
      label: 'Datos Personales',
      path: '/datos-personales',
      permiso: 'guarani.datos_personales.consultar',
    },
  ];

  readonly menuItems = computed<ShellMenuItem[]>(() => {
    const user = this.authService.currentUserSignal();
    // Las opciones administrativas siguen reservadas a la sede principal; el
    // resto de las sedes accede a Pendientes, Matriculados (con alcance) y
    // Datos Personales. El shell además filtra cada ítem por su permiso.
    const esSedePrincipal = user?.geograficaId == null || user.geograficaId === 1;
    return esSedePrincipal
      ? this.allMenuItems
      : this.allMenuItems.filter((item) =>
          ['/pendientes-pre-guarani', '/matriculados', '/datos-personales'].includes(item.path),
        );
  });
}
